# Sign in and sign up

Job: let a renter or lister get an account in under a minute, by the method they already use, and tell us just enough to show them the right places. · Users: house hunters (students, job holders), listers, people returning from a "Sign in to save / message" prompt. · Use cases: UC3, UC4, UC6 (PAGES_PLAN §2.2).

Route: `/[lang]/signin?next=…`, one page whose card changes step. Each step is shown in the URL (`?step=code`) so Back moves between steps and a refresh does not lose the place; the phone or email being verified is kept in session storage, never in the URL.

## Methods

| Method | Why | Backend (Phase B) |
|---|---|---|
| Mobile number + SMS code | Most renters live on their phone; no password to forget | `POST /v1/auth/otp/request`, `/verify`; SMS gateway; Turnstile before sending |
| Google | Common on Android; one tap | OAuth via django-allauth headless |
| Facebook | Most Dhaka renters already use Facebook groups to hunt | OAuth via django-allauth headless |
| Email + code | For people who keep their number private | Same OTP endpoints with `channel: email` |
| Email + password | For returning users who set one in Settings | allauth login; "Forgot password" sends a code |

New accounts are always created through a verified phone or email (code) or a social provider. A password is optional and is set later in Settings.

## Steps, in the order users go through them

| # | Step | User question | What is on it |
|---|---|---|---|
| 1 | Start | "How do I get in?" | Title, phone field (+880 fixed, typed as `01X XXXX XXXX`, Bangla digits OK), Continue; "or" divider; Continue with Google, Facebook, email; terms line with links; privacy line |
| 2a | Phone code | "Did it work? What if the SMS doesn't come?" | Masked number with "Change"; 6-box code field with SMS autofill and paste; auto-submit on the 6th digit; resend countdown (60 s); "Didn't get the code?" opens a help dialog |
| 2b | Email | "Code or password?" | Email field; Send me a code (primary); "Use my password instead" reveals the password field with show/hide and "Forgot password?" |
| 2c | Email code | same as 2a | Masked email, code field, resend countdown, help dialog |
| 3 | About you (new accounts only) | "What do they need from me, and why?" | First and last name; "I'm here to" find a place / list a place / both (cards); gender: woman / man / prefer not to say, with the reason (women-only and men-only seats); what you do: student / job holder / other, with the institution or workplace (optional, "used for commute times"); "I'm 18 or older" and "I agree to the Terms and Privacy Policy" (both required) |
| 4 | What you're looking for (if finding) | "Will this show me better places?" | Type (seat, room, mess, flat; multi), areas (multi), budget up to (chips), move in (now / next month / later), alerts: text me new matches (off by default), email me (off by default). "Skip for now" is always there |
| 5 | Done | — | Toast "Welcome, {name}"; go to `next`, or to a search built from step 4, or to the list flow if they came to list |

Returning users go 1 → 2 → `next` with a "Welcome back" toast.

## Dialogs and messages

- **"Didn't get the code?" dialog:** check the number (with Change), wait for the countdown and resend, try email instead, signal and Do-Not-Disturb tip for SMS, contact help.
- **Leaving sign-up (decided 11 Dec 2026: no dialog):** the account already exists, so leaving loses nothing but typed answers. Next.js cannot hold an in-app navigation, and the browser's own "Leave site?" prompt cannot be worded, so it would alarm people for no reason. Instead the header account menu shows "Finish sign-up" until the profile is complete, and that link opens step 3 again.
- **Inline errors:** wrong code (attempts left), code expired (send a new one), too many tries (live countdown), number or email not valid, provider cancelled or failed (try again or use another way), network offline (kept your input, try again), service unavailable (try again; reference shown).
- **Toasts:** code sent, code sent again, welcome.

## Bold moment

The midnight side panel changes with the step: the Dhaka street with a To-Let tag on step 1, a phone receiving the SMS on the code step, and a short checklist of what the answers unlock on steps 3 and 4.

## States

default · sending (button busy) · code sent · verifying · wrong / expired / locked · provider redirecting · offline · service unavailable · signed in already (redirect to `next`).

## Phone

Single column; the side panel shrinks to a short band above the card on step 1 and disappears on later steps so the keyboard has room. The primary button is full width. Code field digits are up to 48 px boxes (52 px from 640 px) and shrink to fit at 360 px. No tab bar on this page (it steps aside through `data-bottom-bar="none"`).

## References (patterns only)

Airbnb (identifier-first "Continue with phone", then social buttons), Pathao and bKash (BD mobile number with +880 and SMS code), Booking.com (email code vs password), Mobbin OTP screens (single input drawn as boxes, resend timer).

## Review

To fill after build: widths 390 / 768 / 1024 / 1440, bn and en, keyboard path, axe, the Playwright flow.

## Demo disclosures

Sign-in and profile forms open the demo terms and privacy notes in place. Closing either keeps the entered fields and restores focus. The launch version still requires approved, versioned policies.

## Typography and motion

The form sits directly on the warm canvas. Keep the street illustration on the midnight panel. The heading and lead enter separately for each sign-in and sign-up step. Only the heading and lead remount for their entrance. The form keeps its focus behaviour. Never split Bangla characters or conjuncts to animate a heading.

The account chip and lister name accept a first-party avatar thumbnail only when the service provides one. Samples use initials. A missing image leaves that fallback visible. An account without a name keeps the neutral person icon.
