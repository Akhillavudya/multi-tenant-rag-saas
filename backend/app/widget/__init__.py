"""The embeddable widget's static assets.

No Python here beyond this file, and that is the point: `loader.js`,
`frame.html`, `frame.css` and `frame.js` are shipped verbatim to browsers on
websites we have never seen. They are served by `app/api/widget.py`, which
resolves this directory from `__file__` rather than from the working directory
— uvicorn, Celery, pytest and Docker all start somewhere different.

This module exists so the directory is a package: setuptools includes package
data (see `pyproject.toml`), and a plain directory of files would be dropped
from a built wheel.
"""
