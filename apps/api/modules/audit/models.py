from django.db import models


class Action(models.TextChoices):
    PLACE_APPROVED = "place_approved"
    PLACE_SENT_BACK = "place_sent_back"
    PLACE_TAKEN_DOWN = "place_taken_down"
    PLACE_CHECKED = "place_checked"
    REPORT_ACTIONED = "report_actioned"
    REPORT_DISMISSED = "report_dismissed"
    QUESTION_ANSWERED = "question_answered"
    STORY_PUBLISHED = "story_published"
    STORY_DECLINED = "story_declined"
    PERSON_SUSPENDED = "person_suspended"
    PERSON_RESTORED = "person_restored"
    CONTACT_SEEN = "contact_seen"
    ROLE_CHANGED = "role_changed"
    SECOND_STEP_SET = "second_step_set"
    SECOND_STEP_RESET = "second_step_reset"
    MONEY_RECORDED = "money_recorded"
    MONEY_REVERSED = "money_reversed"
    ADMIN_CHANGED = "admin_changed"


class Entry(models.Model):
    """One thing a member of staff did or looked at. The database refuses to change or delete a
    row (migration 0001), so the log can be trusted. Names are looked up when it is read: only
    account ids are kept."""

    at = models.DateTimeField(db_index=True)
    # The staff account (identity public id); empty for a command run on the server.
    actor = models.SlugField(max_length=24, blank=True, db_index=True)
    action = models.CharField(max_length=20, choices=Action.choices, db_index=True)
    # What it was done to: a place, a report reference, an account.
    target = models.CharField(max_length=80, blank=True)
    # The reason they gave, or what changed.
    note = models.CharField(max_length=1000, blank=True)

    class Meta:
        ordering = ["-id"]

    def __str__(self) -> str:
        return f"{self.action} {self.target}"
