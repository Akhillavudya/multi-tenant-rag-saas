/**
 * The chat client, running inside the widget iframe.
 *
 * Its job in one line: turn `POST /widget/chat` — an SSE stream of tokens — into
 * a conversation a stranger can use without instructions.
 *
 * ─── Why fetch() and not EventSource ───────────────────────────────────────
 *
 * `EventSource` is the browser's built-in SSE client and it cannot be used here,
 * for two independent reasons: it only issues GET requests (our question is a
 * POST body), and it cannot set headers (our credential is `X-Bot-Key`).
 * Neither is configurable. So the stream is read from `fetch()` with a
 * `ReadableStream` reader and the SSE frames are parsed by hand — about fifteen
 * lines, and it is worth understanding what those fifteen lines do:
 *
 *   event: token          <- the frame name
 *   data: {"text":"Hi"}   <- one JSON payload
 *                         <- a BLANK LINE terminates the frame
 *
 * The blank line is the delimiter, which is why the server JSON-encodes every
 * payload: a raw answer fragment containing a blank line would otherwise split
 * one token into two frames.
 *
 * ─── The rule that keeps this safe ─────────────────────────────────────────
 *
 * Every string that came from the network is written with `textContent`, never
 * `innerHTML`. Answers are LLM output built from documents a customer uploaded;
 * treating that as markup would mean any document containing a `<script>` tag
 * could run code on every site embedding that bot. There is no markdown
 * renderer here for exactly this reason — adding one means adding a sanitiser,
 * and that is a Phase 6 decision with its own tests, not a convenience.
 */
(function () {
  "use strict";

  var api = null; // API base URL, from the loader
  var botKey = null; // the public key, from the loader
  var parentOrigin = null; // the embedding page, stamped by the browser
  var conversationId = null; // set by the server's `meta` frame
  var streaming = false;
  var started = false;

  var log = document.getElementById("log");
  var form = document.getElementById("composer");
  var input = document.getElementById("question");
  var send = document.getElementById("send");
  var status = document.getElementById("status");
  var nameEl = document.getElementById("bot-name");
  var suggestions = document.getElementById("suggestions");
  var branding = document.getElementById("branding");
  var closeButton = document.getElementById("close");

  // Disabled until the config lands. Typing into a composer that has nowhere to
  // send the message is worse than a moment of greyed-out input — the visitor
  // writes a paragraph and loses it.
  input.disabled = true;
  send.disabled = true;

  // ── The handshake with the loader ───────────────────────────────────────
  //
  //   frame -> loader   ready
  //   loader -> frame   init { botKey, apiBase }
  //
  // `ready` is posted to "*" because at this instant we do not know the parent's
  // origin — that is precisely what the reply tells us. Sending to a wildcard is
  // only safe when the message carries nothing worth protecting, and this one is
  // a three-letter string with no payload at all.

  window.addEventListener("message", function (event) {
    var data = event.data || {};
    if (data.type !== "init" || started) return;

    started = true;
    botKey = data.botKey;
    api = String(data.apiBase || "").replace(/\/+$/, "");
    // `event.origin` is stamped by the BROWSER and cannot be forged by the
    // embedding page's JavaScript. It is what the server's domain allowlist is
    // checked against, forwarded as `X-Widget-Origin` on every call below —
    // our own requests are same-origin, so the real `Origin` header would be
    // absent and the allowlist would never fire.
    parentOrigin = event.origin;

    loadConfig();
  });

  function toParent(message) {
    // Once the handshake is done we know exactly who to talk to, so the
    // wildcard is dropped.
    window.parent.postMessage(message, parentOrigin || "*");
  }

  window.parent.postMessage({ type: "ready" }, "*");

  // ── Configuration ───────────────────────────────────────────────────────

  function headers(extra) {
    var base = { "X-Bot-Key": botKey };
    if (parentOrigin) base["X-Widget-Origin"] = parentOrigin;
    for (var key in extra || {}) base[key] = extra[key];
    return base;
  }

  function loadConfig() {
    fetch(api + "/widget/config", { headers: headers() })
      .then(function (response) {
        if (!response.ok) throw response;
        return response.json();
      })
      .then(applyConfig)
      .catch(function (error) {
        // A failed config is terminal — there is no useful degraded mode, and
        // the composer stays disabled so a visitor cannot type into a widget
        // that has nowhere to send it.
        setStatus("Unavailable");
        input.disabled = true;
        send.disabled = true;
        addError(configErrorMessage(error));
      });
  }

  function applyConfig(config) {
    document.documentElement.style.setProperty("--accent", config.accent);
    document.title = config.name;
    nameEl.textContent = config.name;
    setStatus("Online");
    input.disabled = false;
    send.disabled = false;

    if (config.show_branding) branding.hidden = false;

    addMessage("bot", config.greeting);
    renderSuggestions(config.suggested_questions || []);

    // The launcher lives in the parent document, so the loader needs these
    // three values to match the bot's branding. Nothing else crosses.
    toParent({
      type: "config",
      accent: config.accent,
      position: config.position,
      launcherLabel: config.launcher_label,
    });
  }

  function configErrorMessage(error) {
    if (error && error.status === 401) return "This chat widget is misconfigured (invalid key).";
    if (error && error.status === 403) return "This chat widget is not available on this site.";
    return "The chat service is unreachable right now.";
  }

  function renderSuggestions(questions) {
    suggestions.textContent = "";
    if (!questions.length) return;

    questions.forEach(function (question) {
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip";
      chip.textContent = question;
      chip.addEventListener("click", function () {
        ask(question);
      });
      suggestions.appendChild(chip);
    });
    suggestions.hidden = false;
  }

  // ── Rendering ───────────────────────────────────────────────────────────

  function addMessage(role, text) {
    var node = document.createElement("div");
    node.className = "msg " + role;
    node.textContent = text || "";
    log.appendChild(node);
    scrollToEnd();
    return node;
  }

  function addError(text) {
    var node = addMessage("error", text);
    // Errors are announced immediately rather than politely: unlike an answer,
    // the visitor is waiting on this one and cannot tell from silence that
    // anything happened.
    node.setAttribute("role", "alert");
    return node;
  }

  function addPending() {
    var node = document.createElement("div");
    node.className = "msg bot";
    var dots = document.createElement("span");
    dots.className = "dots";
    dots.setAttribute("aria-label", "Thinking");
    dots.appendChild(document.createElement("span"));
    dots.appendChild(document.createElement("span"));
    dots.appendChild(document.createElement("span"));
    node.appendChild(dots);
    log.appendChild(node);
    scrollToEnd();
    return node;
  }

  function addCitations(node, citations) {
    if (!citations || !citations.length) return;

    var list = document.createElement("div");
    list.className = "citations";
    citations.forEach(function (citation) {
      var chip = document.createElement("span");
      chip.className = "citation";
      // `citation` is the pre-formatted "[1] handbook.pdf p.3" the server
      // built; `source` is the bare filename. Prefer the former, fall back so
      // an older server never renders an empty chip.
      chip.textContent = citation.citation || citation.source || "source";
      chip.title = chip.textContent;
      list.appendChild(chip);
    });
    node.appendChild(list);
    scrollToEnd();
  }

  function scrollToEnd() {
    log.scrollTop = log.scrollHeight;
  }

  function setStatus(text) {
    status.textContent = text;
  }

  // ── Sending ─────────────────────────────────────────────────────────────

  function ask(question) {
    question = (question || "").trim();
    if (!question || streaming) return;

    suggestions.hidden = true;
    addMessage("user", question);
    input.value = "";
    autoGrow();
    setBusy(true);

    var pending = addPending();
    var answer = "";
    var firstToken = true;

    // An idempotency key, generated per question and reused if the request is
    // retried. The server records it on the answer, so a retry after a dropped
    // connection replays the stored answer instead of paying for a second
    // generation — and the customer is not billed twice for one question.
    var clientMessageId = uuid();

    stream(question, clientMessageId, {
      onToken: function (text) {
        if (firstToken) {
          firstToken = false;
          pending.textContent = "";
          setStatus("Typing…");
        }
        answer += text;
        // textContent, on every single token. See the module header.
        pending.textContent = answer;
        scrollToEnd();
      },
      onDone: function (payload) {
        if (firstToken) pending.textContent = answer || "…";
        addCitations(pending, payload.citations);
        finish();
      },
      onError: function (message) {
        pending.remove();
        addError(message);
        finish();
      },
    });

    function finish() {
      setBusy(false);
      setStatus("Online");
      input.focus();
    }
  }

  function setBusy(busy) {
    streaming = busy;
    input.disabled = busy;
    send.disabled = busy;
    // Without this a visitor can send three questions in two seconds, spend
    // three messages of their host's monthly quota, and receive three
    // interleaved answers.
  }

  function stream(question, clientMessageId, handlers) {
    var body = {
      question: question,
      client_message_id: clientMessageId,
    };
    // Omitted rather than sent as null on the first message: the server treats
    // an unknown id by silently starting a new thread, but an explicit null
    // fails validation.
    if (conversationId) body.conversation_id = conversationId;

    fetch(api + "/widget/chat", {
      method: "POST",
      headers: headers({ "Content-Type": "application/json" }),
      body: JSON.stringify(body),
    })
      .then(function (response) {
        if (!response.ok) {
          // A non-200 arrives as JSON, not as a stream: everything that can
          // fail with a real status code is decided by the server BEFORE the
          // first byte of the answer (see api/chat.py). So this branch has a
          // body worth reading.
          return response
            .json()
            .catch(function () {
              return null;
            })
            .then(function (payload) {
              handlers.onError(httpErrorMessage(response.status, payload));
            });
        }
        return readStream(response, handlers);
      })
      .catch(function () {
        // Network-level failure: DNS, offline, CORS, a proxy that dropped the
        // connection. There is no status code to interpret.
        handlers.onError("Connection lost. Please try again.");
      });
  }

  function readStream(response, handlers) {
    var reader = response.body.getReader();
    var decoder = new TextDecoder();
    var buffer = "";

    function pump() {
      return reader.read().then(function (result) {
        if (result.done) return;

        // `stream: true` matters: a multi-byte character can be split across
        // two network chunks, and decoding each chunk independently would turn
        // "é" into two replacement characters at the seam.
        buffer += decoder.decode(result.value, { stream: true });

        // A frame ends at a blank line. Anything after the last one is a
        // partial frame and stays in the buffer for the next chunk.
        var frames = buffer.split("\n\n");
        buffer = frames.pop();

        frames.forEach(function (frame) {
          handleFrame(frame, handlers);
        });

        return pump();
      });
    }

    return pump();
  }

  function handleFrame(frame, handlers) {
    var name = "";
    var raw = "";

    frame.split("\n").forEach(function (line) {
      if (line.indexOf("event: ") === 0) name = line.slice(7);
      else if (line.indexOf("data: ") === 0) raw = line.slice(6);
    });

    if (!name || !raw) return;

    var payload;
    try {
      payload = JSON.parse(raw);
    } catch (error) {
      return; // a truncated frame is skipped, not thrown
    }

    if (name === "meta") {
      // Arrives before any model work, so the thread id is known even if the
      // connection drops mid-answer.
      conversationId = payload.conversation_id || conversationId;
    } else if (name === "token") {
      handlers.onToken(payload.text || "");
    } else if (name === "done") {
      handlers.onDone(payload);
    } else if (name === "error") {
      handlers.onError(streamErrorMessage(payload));
    }
  }

  // ── Error copy ──────────────────────────────────────────────────────────
  //
  // Every message below is written for a visitor on someone else's website who
  // does not know what a rate limit is and cannot fix anything. It says what
  // happened and what to do — never a status code, never a stack trace, and
  // never anything that describes our infrastructure.

  function httpErrorMessage(httpStatus, payload) {
    var detail = payload && payload.detail;
    var code = detail && detail.error;

    if (code === "plan_limit_reached" || code === "message_limit_reached") {
      return "This chat has reached its monthly message limit.";
    }
    if (httpStatus === 429) {
      return "You're sending messages a little too quickly. Please wait a moment.";
    }
    if (httpStatus === 401 || httpStatus === 403) {
      return "This chat widget is not available on this site.";
    }
    if (httpStatus === 422) {
      return "That message could not be sent. Please try rephrasing it.";
    }
    return "Something went wrong. Please try again.";
  }

  function streamErrorMessage(payload) {
    var code = payload && payload.error;
    if (code === "provider_unavailable" || code === "search_unavailable") {
      return "The assistant is temporarily unavailable. Please try again in a moment.";
    }
    return "Something went wrong while answering. Please try again.";
  }

  // ── Input handling ──────────────────────────────────────────────────────

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    ask(input.value);
  });

  input.addEventListener("keydown", function (event) {
    // Enter sends, Shift+Enter makes a newline — the convention every chat
    // interface uses, so it needs no explaining. `isComposing` guards an IME:
    // pressing Enter to select a Japanese or Chinese candidate must not send
    // the half-finished message.
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      ask(input.value);
    }
  });

  input.addEventListener("input", autoGrow);

  function autoGrow() {
    // Reset first: without it the textarea can only ever grow, because
    // scrollHeight never reports less than the current height.
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 120) + "px";
  }

  // ── Closing ─────────────────────────────────────────────────────────────

  closeButton.addEventListener("click", function () {
    toParent({ type: "close" });
  });

  document.addEventListener("keydown", function (event) {
    // A keydown inside this document does not bubble to the parent, so Escape
    // has to be relayed explicitly — otherwise Escape works everywhere on the
    // page except inside the chat, which is where a user will press it.
    if (event.key === "Escape") toParent({ type: "close" });
  });

  window.addEventListener("message", function (event) {
    if ((event.data || {}).type === "open") input.focus();
  });

  // ── Utilities ───────────────────────────────────────────────────────────

  function uuid() {
    // `crypto.randomUUID` is unavailable on non-HTTPS origins and in older
    // Safari. The fallback does not need to be cryptographically strong — this
    // value is an idempotency key scoped to one conversation, not a credential.
    if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      var r = (Math.random() * 16) | 0;
      var v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }
})();
