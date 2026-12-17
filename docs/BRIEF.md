# IRCTC OneJourney Product And Engineering Brief

## Product Thesis

Passengers experience one journey. IRCTC-style railway flows often feel like
separate transactions: search, availability, passenger entry, payment, PNR,
cancellation, TDR, refund and support. OneJourney keeps those moments connected.

## Research Constraints

- Do not use live IRCTC login, payment, railway availability or refund APIs.
- Do not use official logos, seals or government styling.
- Treat railway rules as deterministic product constraints, not AI decisions.
- Make simulated data explicit in the interface and documentation.

## Information Architecture

- Plan: route, date, passengers and natural-language travel need.
- Compare: ranked train/class options, availability and explanation.
- Book: saved passengers, berth preferences, fare breakdown and payment state.
- My journey: confirmed ticket, live status, preparation and disruption impact.
- Resolution: cancellation/TDR route, evidence, ownership and refund timeline.
- Operator: mock service ownership and refund queue.

## Working Vertical Slice

```text
Natural-language travel need
-> structured search
-> compare trains/classes
-> select passengers
-> review fare
-> simulated payment
-> confirmed ticket
-> journey hub
-> delay event
-> missed connection risk
-> refund/TDR route
-> concerned railway timeline
```

## Design Principles

- Start from the passenger's intent, not a portal full of links.
- Explain why each recommendation is shown.
- Separate preferences from guarantees.
- Keep payment recovery calm: never ask users to pay twice after bank
  authorisation.
- In disruption, show what changed, what it means, what options remain, and who
  owns the decision.
- Make mobile a first-class journey-management surface.

## State Machines

Payment:

```text
IDLE
-> PAYMENT_INITIATED
-> BANK_AUTHORISED
-> BOOKING_PENDING
-> BOOKING_CONFIRMED
```

Refund:

```text
REVIEW_ELIGIBILITY
-> TDR_SUBMITTED
-> RECEIVED_BY_IRCTC
-> SENT_TO_CONCERNED_RAILWAY
-> WAITING_FOR_DECISION
-> REFUND_APPROVED
-> CREDITED
```

## Mock APIs

- Search and availability service returns deterministic train/class options.
- Reservation engine returns PNR, coach and berth details.
- Payment gateway can return confirmed or bank-authorised timeout.
- Train-running feed emits a 250-minute delay.
- Refund workflow service creates case `RF-2048`.
- Concerned railway mock owns the active refund decision.

## OpenAI Boundary

Use AI for:

- parsing natural-language travel needs into constraints;
- explaining RAC, waitlist, charting and TDR language;
- turning passenger disruption descriptions into structured facts;
- multilingual or low-literacy explanations.

Do not use AI for:

- deciding ticket availability;
- allocating berths;
- calculating final refund entitlement;
- approving TDR cases;
- inventing missing railway reasons.

## Acceptance Criteria

- A user can complete the happy path from travel need to confirmed journey hub.
- A payment timeout produces "do not pay again" recovery and reconciliation.
- A delay event explains passenger impact, not just train status.
- A TDR claim creates a visible timeline with current owner and next action.
- The same core flow works on mobile and desktop.
