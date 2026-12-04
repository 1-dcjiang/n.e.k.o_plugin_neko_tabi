"""Backend package for Nekotabi's plugin-owned companion state.

The host SDK entry lives in ``backend.plugin``; keeping this package init free of
SDK imports lets the pure memory/persona tests run without the host source tree.
"""
