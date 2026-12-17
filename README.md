# IRCTC OneJourney

An unofficial prototype that reimagines IRCTC as one connected railway
journey lifecycle instead of separate booking, PNR, cancellation, TDR and support
transactions.

## Demo slice

- Natural-language travel need to structured search preferences
- Train and class comparison with explanation
- Saved passengers, berth caveats and fare review
- Simulated payment timeout and reconciliation
- Confirmed journey hub
- Delay event with missed-connection impact
- TDR/refund status timeline and operator view

## Run

```bash
npm run dev
```

The app runs on `http://localhost:3100`.

## Validate

```bash
npm run check
npm run build
```

All integrations are mocked. This is not an official IRCTC product, does not use
live railway data, and does not connect to real payment or refund systems.
