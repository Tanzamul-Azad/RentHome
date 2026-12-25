from django.urls import path

from .views import (
    BlockView,
    InboxView,
    ListingMessageView,
    ListingNumberView,
    ListingVisitView,
    ReadView,
    ReplyView,
    ThreadView,
    UnreadView,
    VisitAnswerView,
    VisitView,
)

THREAD = "me/messages/<slug:public_id>"

urlpatterns = [
    path(
        "listings/<slug:public_id>/messages", ListingMessageView.as_view(), name="listing-message"
    ),
    path("listings/<slug:public_id>/number", ListingNumberView.as_view(), name="listing-number"),
    path("listings/<slug:public_id>/visits", ListingVisitView.as_view(), name="listing-visit"),
    path("me/messages", InboxView.as_view(), name="me-messages"),
    # Before the threads: a conversation id always starts with "c-".
    path("me/messages/unread", UnreadView.as_view(), name="me-messages-unread"),
    path(THREAD, ThreadView.as_view(), name="me-thread"),
    path(f"{THREAD}/reply", ReplyView.as_view(), name="me-thread-reply"),
    path(f"{THREAD}/read", ReadView.as_view(), name="me-thread-read"),
    path(f"{THREAD}/visits", VisitView.as_view(), name="me-thread-visit"),
    path(
        f"{THREAD}/visits/<int:message>", VisitAnswerView.as_view(), name="me-thread-visit-answer"
    ),
    path(f"{THREAD}/block", BlockView.as_view(), name="me-thread-block"),
]
