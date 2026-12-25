"""Request and response shapes, the same as packages/contracts/src/auth.ts."""

from rest_framework import serializers

from .roles import SECTIONS


class OtpRequestSerializer(serializers.Serializer[dict[str, str]]):
    channel = serializers.ChoiceField(["sms", "email"])
    to = serializers.CharField(min_length=3, max_length=254)


class OtpRequestedSerializer(serializers.Serializer[dict[str, int]]):
    expiresIn = serializers.IntegerField(min_value=1)  # noqa: N815
    resendIn = serializers.IntegerField(min_value=0)  # noqa: N815


class OtpVerifySerializer(OtpRequestSerializer):
    code = serializers.RegexField(r"^\d{6}$")


class PasswordLoginSerializer(serializers.Serializer[dict[str, str]]):
    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(min_length=1, max_length=200, trim_whitespace=False)


class SignInMethodsSerializer(serializers.Serializer[dict[str, object]]):
    methods = serializers.ListField(child=serializers.ChoiceField(["sms", "google", "email"]))


class SocialStartSerializer(serializers.Serializer[dict[str, str]]):
    next = serializers.CharField(
        max_length=500, allow_blank=True, help_text="Where the web takes them after signing in."
    )


class SocialStartedSerializer(serializers.Serializer[dict[str, str]]):
    url = serializers.URLField(help_text="The provider's page to open.")


class SessionUserSerializer(serializers.Serializer[dict[str, object]]):
    id = serializers.CharField()
    firstName = serializers.CharField(allow_null=True)  # noqa: N815
    avatarPath = serializers.CharField(allow_null=True, required=False)  # noqa: N815
    phoneMasked = serializers.CharField(allow_null=True)  # noqa: N815
    email = serializers.CharField(allow_null=True)
    intent = serializers.ChoiceField(["find", "list", "both"], allow_null=True)
    profileComplete = serializers.BooleanField()  # noqa: N815
    search = serializers.CharField(
        allow_blank=True, help_text="The search their answers describe, as a query string."
    )
    staff = serializers.ListField(
        child=serializers.ChoiceField(list(SECTIONS)),
        help_text="The staff console sections this person may open.",
    )


class SessionSerializer(serializers.Serializer[dict[str, object]]):
    user = SessionUserSerializer(allow_null=True)


class SignedInSerializer(serializers.Serializer[dict[str, object]]):
    user = SessionUserSerializer()
    isNew = serializers.BooleanField()  # noqa: N815


class ProfileSavedSerializer(serializers.Serializer[dict[str, object]]):
    user = SessionUserSerializer()


class ProfileInputSerializer(serializers.Serializer[dict[str, object]]):
    firstName = serializers.CharField(min_length=1, max_length=40)  # noqa: N815
    lastName = serializers.CharField(max_length=40, allow_blank=True)  # noqa: N815
    intent = serializers.ChoiceField(["find", "list", "both"])
    gender = serializers.ChoiceField(["woman", "man", "unsaid"])
    occupation = serializers.ChoiceField(["student", "job", "other"], allow_null=True)
    institution = serializers.CharField(max_length=80, allow_null=True, allow_blank=True)
    adult = serializers.BooleanField()
    terms = serializers.BooleanField()

    def validate_adult(self, value: bool) -> bool:
        if not value:
            raise serializers.ValidationError("Adults only during the pilot.", code="required")
        return value

    def validate_terms(self, value: bool) -> bool:
        if not value:
            raise serializers.ValidationError("The terms must be accepted.", code="required")
        return value


class PreferencesInputSerializer(serializers.Serializer[dict[str, object]]):
    categories = serializers.ListField(
        child=serializers.ChoiceField(["seat", "room", "mess", "flat"]), max_length=4
    )
    areas = serializers.ListField(child=serializers.SlugField(max_length=40), max_length=10)
    maxBudget = serializers.IntegerField(min_value=1, allow_null=True)  # noqa: N815
    moveIn = serializers.ChoiceField(  # noqa: N815
        ["now", "next-month", "later"], allow_null=True
    )


class AccountEditSerializer(serializers.Serializer[dict[str, object]]):
    version = serializers.IntegerField(min_value=1, help_text="The version the person was editing.")
    firstName = serializers.CharField(min_length=1, max_length=40)  # noqa: N815
    lastName = serializers.CharField(max_length=40, allow_blank=True)  # noqa: N815
    intent = serializers.ChoiceField(["find", "list", "both"])
    gender = serializers.ChoiceField(["woman", "man", "unsaid"])
    occupation = serializers.ChoiceField(["student", "job", "other"], allow_null=True)
    institution = serializers.CharField(max_length=80, allow_null=True, allow_blank=True)
    language = serializers.ChoiceField(["bn", "en"])


class AccountDetailsSerializer(serializers.Serializer[dict[str, object]]):
    """Everything a person told us about themselves, for their own settings page."""

    firstName = serializers.CharField(allow_blank=True)  # noqa: N815
    lastName = serializers.CharField(allow_blank=True)  # noqa: N815
    intent = serializers.ChoiceField(["find", "list", "both"], allow_null=True)
    gender = serializers.ChoiceField(["woman", "man", "unsaid"], allow_null=True)
    occupation = serializers.ChoiceField(["student", "job", "other"], allow_null=True)
    institution = serializers.CharField(allow_blank=True)
    language = serializers.ChoiceField(["bn", "en"])
    phoneMasked = serializers.CharField(allow_null=True)  # noqa: N815
    email = serializers.CharField(allow_null=True)
    google = serializers.BooleanField(help_text="Signs in with a Google account.")
    since = serializers.DateTimeField()
    version = serializers.IntegerField()
    preferences = PreferencesInputSerializer()
    search = serializers.CharField(allow_blank=True)
