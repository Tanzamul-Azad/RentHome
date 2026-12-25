"""Tables whose rows are never changed or deleted, enforced by the database itself."""

from django.db import migrations


def append_only(table: str) -> migrations.RunSQL:
    """A migration step that makes PostgreSQL refuse UPDATE and DELETE on `table`."""
    keep = f"{table}_keep"
    return migrations.RunSQL(
        sql=f"""
            CREATE FUNCTION {keep}() RETURNS trigger LANGUAGE plpgsql AS $$
            BEGIN
                RAISE EXCEPTION 'rows of {table} are never changed or deleted';
            END $$;
            CREATE TRIGGER {keep} BEFORE UPDATE OR DELETE ON {table}
            FOR EACH ROW EXECUTE FUNCTION {keep}();
        """,
        reverse_sql=f"DROP TRIGGER {keep} ON {table}; DROP FUNCTION {keep}();",
    )
