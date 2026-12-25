"""Staff lists: a page at a time, older rows by the last id seen."""

from rest_framework.request import Request

from .problems import ApiProblem

PAGE = 30


def before(request: Request) -> int | None:
    """The `before` query parameter: only rows with a smaller id."""
    value = request.query_params.get("before")
    if not value:
        return None
    if not value.isdecimal() or len(value) > 18:
        raise ApiProblem(400, "VALIDATION", errors=[{"field": "before", "code": "invalid"}])
    return int(value)
