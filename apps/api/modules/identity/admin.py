from django.contrib import admin

from .models import Account, Preferences


@admin.register(Account)
class AccountAdmin(admin.ModelAdmin[Account]):
    list_display = ["public_id", "first_name", "intent", "profile_complete", "created_at"]
    list_filter = ["intent", "profile_complete"]
    search_fields = ["public_id", "first_name", "phone", "user__email"]
    readonly_fields = ["user", "public_id", "created_at", "terms_accepted_at", "version"]


@admin.register(Preferences)
class PreferencesAdmin(admin.ModelAdmin[Preferences]):
    list_display = ["account", "max_budget", "sms_alerts", "email_alerts", "updated_at"]
