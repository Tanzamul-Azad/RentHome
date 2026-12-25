"""Request and response shapes (packages/contracts messages.ts)."""

from typing import Any

from rest_framework import serializers

from .models import VisitState


class TextSerializer(serializers.Serializer[dict[str, str]]):
    text = serializers.CharField(min_length=1, max_length=1000)


class VisitTimeSerializer(serializers.Serializer[dict[str, Any]]):
    at = serializers.DateTimeField()


class VisitAnswerSerializer(serializers.Serializer[dict[str, str]]):
    state = serializers.ChoiceField(
        [VisitState.AGREED, VisitState.DECLINED, VisitState.CANCELLED],
    )


class BlockSerializer(serializers.Serializer[dict[str, bool]]):
    blocked = serializers.BooleanField()


class NumberSerializer(serializers.Serializer[dict[str, Any]]):
    phone = serializers.CharField()
    whatsapp = serializers.BooleanField(help_text="The lister also answers on WhatsApp.")
    hours = serializers.CharField(allow_blank=True)


class VisitSerializer(serializers.Serializer[dict[str, Any]]):
    at = serializers.DateTimeField()
    state = serializers.ChoiceField(VisitState.choices)
    answer = serializers.BooleanField(help_text="The answer to a visit, not the visit itself.")


class MessageSerializer(serializers.Serializer[dict[str, Any]]):
    id = serializers.IntegerField()
    text = serializers.CharField(allow_blank=True)
    visit = VisitSerializer(allow_null=True)
    mine = serializers.BooleanField()
    at = serializers.DateTimeField()
    warnings = serializers.ListField(child=serializers.ChoiceField(["advance", "code", "link"]))


class ConversationPlaceSerializer(serializers.Serializer[dict[str, Any]]):
    id = serializers.CharField()
    category = serializers.CharField(allow_null=True)
    block = serializers.CharField(allow_null=True)
    photoUrl = serializers.CharField(allow_null=True)  # noqa: N815
    shown = serializers.BooleanField()


class ConversationPersonSerializer(serializers.Serializer[dict[str, Any]]):
    firstName = serializers.DictField(child=serializers.CharField())  # noqa: N815
    avatarPath = serializers.CharField(allow_null=True)  # noqa: N815
    sinceYear = serializers.IntegerField()  # noqa: N815


class _WithField(serializers.Serializer[dict[str, Any]]):
    """`with` is a Python keyword, so the field is added by name."""

    def get_fields(self) -> dict[str, Any]:
        fields = super().get_fields()
        fields["with"] = ConversationPersonSerializer(allow_null=True)
        return fields


class ConversationSerializer(_WithField):
    id = serializers.CharField()
    role = serializers.ChoiceField(["renter", "lister"])
    place = ConversationPlaceSerializer()
    whatsapp = serializers.BooleanField(help_text="The renter can also write on WhatsApp.")
    last = MessageSerializer(allow_null=True)
    unread = serializers.IntegerField()
    blocked = serializers.ChoiceField(["you", "them"], allow_null=True)


class ThreadSerializer(ConversationSerializer):
    hasEarlier = serializers.BooleanField()  # noqa: N815
    messages = MessageSerializer(many=True)
    seenAt = serializers.DateTimeField(allow_null=True)  # noqa: N815


class UnreadSerializer(serializers.Serializer[dict[str, int]]):
    conversations = serializers.IntegerField(help_text="Conversations with something unread.")


class InboxSerializer(serializers.Serializer[dict[str, Any]]):
    conversations = ConversationSerializer(many=True)
