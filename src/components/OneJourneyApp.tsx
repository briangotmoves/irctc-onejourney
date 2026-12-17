"use client";

import { useEffect, useMemo, useState } from "react";

import {
  ClassAvailability,
  PaymentState,
  RankedTrain,
  JourneyStepId,
  TicketStatus,
  TicketSummary,
  View,
  disruptionImpact,
  journeySteps,
  liveTicketStatus,
  parseTravelNeed,
  rankTrains,
  sampleTickets,
  refundTimeline,
  savedPassengers,
  totalFare,
  trainOptions,
} from "@/domain/journey";

import styles from "./OneJourneyApp.module.css";

type Language = "en" | "hi" | "kn";
type PersonaId = "family" | "firstTimer" | "urgent" | "student";
type HelpTopic =
  | "pnr"
  | "cnf"
  | "rac"
  | "wl"
  | "chart"
  | "tdr"
  | "terms"
  | "boarding"
  | "berth"
  | "payment";

const stationCodeByName: Record<string, string> = {
  "New Delhi": "NDLS",
  Varanasi: "BSB",
  "Varanasi Jn": "BSB",
};

const monthByShortName: Record<string, number> = {
  Jan: 0,
  Feb: 1,
  Mar: 2,
  Apr: 3,
  May: 4,
  Jun: 5,
  Jul: 6,
  Aug: 7,
  Sep: 8,
  Oct: 9,
  Nov: 10,
  Dec: 11,
};

const shortMonths = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const shortWeekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function getStationCode(station: string) {
  return (
    stationCodeByName[station] ??
    station
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 4)
      .toUpperCase()
  );
}

function parseDisplayDate(value: string) {
  const match = /^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/.exec(value.trim());

  if (!match) {
    return null;
  }

  const month = monthByShortName[match[2]];

  if (month === undefined) {
    return null;
  }

  return new Date(Date.UTC(Number(match[3]), month, Number(match[1])));
}

function formatDisplayDate(date: Date) {
  return `${date.getUTCDate()} ${shortMonths[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

function shiftDisplayDate(value: string, days: number) {
  const parsedDate = parseDisplayDate(value);

  if (!parsedDate) {
    return value;
  }

  parsedDate.setUTCDate(parsedDate.getUTCDate() + days);
  return formatDisplayDate(parsedDate);
}

// The rail centre is separate from the selected date so clicking a chip doesn't re-centre the strip.
function buildDateOptions(center: string, selected: string) {
  const parsedDate = parseDisplayDate(center);

  if (!parsedDate) {
    return [];
  }

  return [-2, -1, 0, 1, 2].map((offset) => {
    const optionDate = new Date(parsedDate);
    optionDate.setUTCDate(parsedDate.getUTCDate() + offset);

    return {
      day: optionDate.getUTCDate(),
      isSelected: formatDisplayDate(optionDate) === selected,
      month: shortMonths[optionDate.getUTCMonth()],
      value: formatDisplayDate(optionDate),
      weekday: shortWeekdays[optionDate.getUTCDay()],
    };
  });
}

const languageOptions: Array<{
  code: Language;
  label: string;
  shortLabel: string;
}> = [
  { code: "en", label: "English", shortLabel: "EN" },
  { code: "hi", label: "हिन्दी", shortLabel: "हि" },
  { code: "kn", label: "ಕನ್ನಡ", shortLabel: "ಕ" },
];

const personaNeeds: Record<Language, Record<PersonaId, string>> = {
  en: {
    family: "Parents with me. Direct train before 8am.",
    firstTimer: "First train trip. Keep it simple.",
    urgent: "Important connection after arrival. Safer timing first.",
    student: "Budget trip. Show the sensible low-fare option.",
  },
  hi: {
    family: "माता-पिता साथ हैं। 8 बजे से पहले सीधी ट्रेन चाहिए।",
    firstTimer: "पहली ट्रेन यात्रा। सब सरल रखें।",
    urgent: "आने के बाद जरूरी connection है। सुरक्षित timing पहले।",
    student: "Budget trip. सही कम किराया दिखाएं।",
  },
  kn: {
    family: "ಕುಟುಂಬ ಜೊತೆಗೆ. 8ಕ್ಕೆ ಮೊದಲು ತಲುಪುವ ನೇರ ರೈಲು ಬೇಕು.",
    firstTimer: "ಮೊದಲ ರೈಲು ಪ್ರಯಾಣ. ಸರಳವಾಗಿ ಇರಲಿ.",
    urgent: "ಮುಂದೆ ಮುಖ್ಯ connection ಇದೆ. ಸುರಕ್ಷಿತ timing ಮೊದಲು.",
    student: "Budget trip. ಸರಿಯಾದ ಕಡಿಮೆ fare ತೋರಿಸಿ.",
  },
};

const allPresetNeeds = Object.values(personaNeeds).flatMap((needs) =>
  Object.values(needs),
);

const content = {
  en: {
    actions: {
      backOffice: "Demo ops",
      changeGuide: "Change need",
      close: "Close",
      compare: "Book",
      continue: "Continue this journey",
      findAlternatives: "Find alternatives",
      help: "Guide",
      journey: "Trip",
      login: "Login",
      operator: "Demo ops",
      pay: "Pay",
      plan: "Search",
      reconcile: "Reconcile booking",
      refund: "Help",
      search: "Find trains",
      simulateDelay: "Simulate 4h 10m delay",
      timeout: "Simulate bank timeout",
    },
    header: {
      tagline: "IRCTC booking revamp",
      statusIdle: "Revamp concept",
      statusMock: "Mock data only",
      statusDelay: "Delay active",
      language: "Language",
    },
    auth: {
      account: "Account",
      create: "Create IRCTC account",
      demoUser: "Demo traveller",
      guest: "Continue without login for demo",
      password: "Password or OTP",
      remember: "Keep me signed in on this device",
      secure: ["Saved passengers", "PNR and refund alerts", "Faster checkout"],
      signedIn: "Signed in",
      submit: "Sign in",
      title: "Sign in to IRCTC",
      userId: "Mobile number or user ID",
      body: "Real IRCTC would ask before checkout. This revamp keeps search open, then brings account access forward when you are ready to book.",
    },
    onboarding: {
      eyebrow: "Welcome to IRCTC OneJourney",
      title: "Train booking in three steps.",
      body: "Search, pick a train, checkout once. Help appears only when you need it.",
      languageTitle: "Start in your language",
      personaTitle: "Who is this trip for?",
      cta: "Start",
      skip: "Skip",
      steps: ["Search route", "Pick train", "Checkout once"],
      assurances: [
        "No live booking",
        "IRCTC-style revamp",
        "Hindi and Kannada",
        "Refund help ready",
      ],
    },
    personas: {
      family: {
        title: "Family or parents",
        body: "Direct trains and berth clarity.",
      },
      firstTimer: {
        title: "First train trip",
        body: "Simple words only.",
      },
      urgent: {
        title: "Urgent connection",
        body: "Safer timing first.",
      },
      student: {
        title: "Budget traveller",
        body: "Lower fares first.",
      },
    },
    plan: {
      eyebrow: "Search",
      title: "Where are you going?",
      body: "Enter your route, date, and one simple trip need.",
      intentLabel: "Trip need",
      from: "From",
      to: "To",
      date: "Date",
      passengers: "Passengers",
      savedPassengers: "saved",
      journeyMapTitle: "How it works",
      imageLabel: "Upcoming journey",
      pnrLater: "PNR after checkout",
      termsTitle: "Rail terms",
    },
    lifecycle: ["Search", "Book", "Checkout", "Trip", "Help"],
    compare: {
      eyebrow: "Book",
      title: "Pick your train.",
      bestMatch: "Best match",
      body: "Timing, availability, and fare in one view.",
      ranked: "Best match for your trip need.",
      needMatched: "Need",
      availabilityShown: "Classes",
      acrossClasses: "Across classes",
      recommended: "Best match",
      option: "Option",
      reliability: "reliability",
      classHelp: "Availability terms",
    },
    booking: {
      eyebrow: "Checkout",
      title: "Checkout.",
      body: "Review passengers, fare, and pay once.",
      passengers: "Passengers",
      fareReview: "Fare review",
      saved: "Saved",
      notice: "Berth choice is a request. Final berth comes after booking.",
      ticketFare: "Ticket fare",
      reservation: "Reservation charges",
      platform: "Platform and payment fee",
      total: "Total payable",
      paymentAlertTitle: "Bank approved this payment.",
      paymentAlertBody: "Do not pay again. We are checking ticket status.",
    },
    hub: {
      eyebrow: "My journey",
      title: "New Delhi to Varanasi",
      body: "After booking, the ticket becomes a living journey hub instead of disappearing into separate PNR, cancellation and support tools.",
      confirmed: "Confirmed ticket",
      beforeLeave: "Before you leave",
      liveStatus: "Live status",
      onTime: "On time",
      noDelay: "No delay reported",
      late: "Running late",
      checklist: [
        "Reach New Delhi by 18:00.",
        "Carry one accepted photo ID for each passenger.",
        "Platform will appear here when available.",
      ],
      disruptionTitle: "Your connection is no longer feasible",
      disruptionBody:
        "Expected arrival is now {arrival}. Your connecting train leaves at {connection}, so OneJourney surfaces impact and next valid choices.",
    },
    resolution: {
      eyebrow: "Resolution",
      title: "Review refund route",
      caseTitle: "Refund case RF-2048",
      body: "The goal is not to hide policy. It is to translate the rule-heavy path into ownership, deadlines, evidence and next action.",
      current: "Current situation",
      submit: "Submit TDR claim",
      openOps: "Open operator view",
      newArrival: "New arrival",
      connection: "Connection",
      missedRisk: "Missed risk detected",
      owner: "Current owner",
      nextAction: "Next action from you",
      nothing: "Nothing after filing",
    },
    ops: {
      eyebrow: "Demo ops",
      title: "Refund and disruption control room",
      body: "A second surface shows the mocked backend handoff: payment reconciliation, train-event processing, TDR routing and concerned-railway ownership.",
      queue: "Queue item",
      noClaim: "No claim filed yet",
      chain: "Mock service chain",
    },
    help: {
      close: "Close help",
      title: "What this means",
    },
  },
  hi: {
    actions: {
      backOffice: "डेमो ops",
      changeGuide: "Need बदलें",
      close: "बंद करें",
      compare: "बुक",
      continue: "यही यात्रा जारी रखें",
      findAlternatives: "दूसरे विकल्प खोजें",
      help: "Guide",
      journey: "Trip",
      login: "Login",
      operator: "डेमो ops",
      pay: "Pay",
      plan: "Search",
      reconcile: "बुकिंग जांचें",
      refund: "Help",
      search: "ट्रेन खोजें",
      simulateDelay: "4घं 10मि देरी दिखाएं",
      timeout: "बैंक टाइमआउट दिखाएं",
    },
    header: {
      tagline: "IRCTC booking revamp",
      statusIdle: "Revamp concept",
      statusMock: "केवल डेमो डेटा",
      statusDelay: "देरी चालू",
      language: "भाषा",
    },
    auth: {
      account: "Account",
      create: "IRCTC account बनाएं",
      demoUser: "Demo traveller",
      guest: "Demo के लिए बिना login जारी रखें",
      password: "Password या OTP",
      remember: "इस device पर signed in रखें",
      secure: ["Saved passengers", "PNR और refund alerts", "Faster checkout"],
      signedIn: "Signed in",
      submit: "Sign in",
      title: "IRCTC में sign in करें",
      userId: "Mobile number या user ID",
      body: "Real IRCTC checkout से पहले login मांगेगा। इस revamp में search खुला रहता है और booking से पहले account access साफ दिखता है।",
    },
    onboarding: {
      eyebrow: "IRCTC OneJourney में आपका स्वागत है",
      title: "तीन steps में train booking.",
      body: "Search, train चुनें, एक बार checkout. Help जरूरत पर दिखेगी।",
      languageTitle: "अपनी भाषा से शुरू करें",
      personaTitle: "यह यात्रा किसके लिए है?",
      cta: "Start",
      skip: "छोड़ें",
      steps: ["Route search", "Train चुनें", "एक बार checkout"],
      assurances: [
        "Live booking नहीं",
        "IRCTC-style revamp",
        "हिन्दी और Kannada",
        "Refund help",
      ],
    },
    personas: {
      family: {
        title: "परिवार या माता-पिता",
        body: "सीधी train और berth clarity.",
      },
      firstTimer: {
        title: "पहली ट्रेन यात्रा",
        body: "सरल शब्द.",
      },
      urgent: {
        title: "जरूरी connection",
        body: "Safe timing पहले.",
      },
      student: {
        title: "Budget traveller",
        body: "कम fare पहले.",
      },
    },
    plan: {
      eyebrow: "Search",
      title: "कहां जाना है?",
      body: "Route, date और एक छोटी trip need डालें.",
      intentLabel: "Trip need",
      from: "कहां से",
      to: "कहां तक",
      date: "तारीख",
      passengers: "यात्री",
      savedPassengers: "saved",
      journeyMapTitle: "कैसे काम करता है",
      imageLabel: "आने वाली यात्रा",
      pnrLater: "Checkout के बाद PNR",
      termsTitle: "Rail terms",
    },
    lifecycle: ["Search", "Book", "Checkout", "Trip", "Help"],
    compare: {
      eyebrow: "Book",
      title: "Train चुनें.",
      bestMatch: "Best match",
      body: "Timing, availability और fare एक जगह.",
      ranked: "आपकी need के हिसाब से best match.",
      needMatched: "Need",
      availabilityShown: "Classes",
      acrossClasses: "Classes में",
      recommended: "Best match",
      option: "विकल्प",
      reliability: "reliability",
      classHelp: "Availability terms",
    },
    booking: {
      eyebrow: "Checkout",
      title: "Checkout.",
      body: "Passengers, fare और payment review करें.",
      passengers: "यात्री",
      fareReview: "किराया review",
      saved: "Saved",
      notice: "Berth choice request है. Final berth booking के बाद.",
      ticketFare: "Ticket fare",
      reservation: "Reservation charges",
      platform: "Platform और payment fee",
      total: "Total payable",
      paymentAlertTitle: "Bank ने payment approve किया.",
      paymentAlertBody: "दोबारा pay न करें. Ticket status check हो रहा है.",
    },
    hub: {
      eyebrow: "मेरी यात्रा",
      title: "New Delhi से Varanasi",
      body: "Booking के बाद ticket एक living journey hub बन जाता है, अलग-अलग PNR, cancellation और support tools में खोता नहीं।",
      confirmed: "Confirmed ticket",
      beforeLeave: "निकलने से पहले",
      liveStatus: "Live status",
      onTime: "समय पर",
      noDelay: "कोई देरी नहीं",
      late: "देरी से चल रही है",
      checklist: [
        "18:00 तक New Delhi पहुंचें।",
        "हर passenger का accepted photo ID रखें।",
        "Platform available होते ही यहां दिखेगा।",
      ],
      disruptionTitle: "आपका connection अब feasible नहीं है",
      disruptionBody:
        "Expected arrival अब {arrival} है। Connecting train {connection} पर है, इसलिए OneJourney impact और next choices दिखाता है।",
    },
    resolution: {
      eyebrow: "समाधान",
      title: "Refund route review करें",
      caseTitle: "Refund case RF-2048",
      body: "Policy छिपानी नहीं है। Rule-heavy path को ownership, deadline, evidence और next action में translate करना है।",
      current: "Current situation",
      submit: "TDR claim submit करें",
      openOps: "Operator view खोलें",
      newArrival: "New arrival",
      connection: "Connection",
      missedRisk: "Missed risk detected",
      owner: "Current owner",
      nextAction: "आपका next action",
      nothing: "File करने के बाद कुछ नहीं",
    },
    ops: {
      eyebrow: "डेमो ops",
      title: "Refund और disruption control room",
      body: "Mocked backend handoff: payment reconciliation, train-event processing, TDR routing और concerned-railway ownership.",
      queue: "Queue item",
      noClaim: "अभी claim filed नहीं",
      chain: "Mock service chain",
    },
    help: {
      close: "मदद बंद करें",
      title: "इसका मतलब",
    },
  },
  kn: {
    actions: {
      backOffice: "ಡೆಮೋ ops",
      changeGuide: "Need ಬದಲಿಸಿ",
      close: "ಮುಚ್ಚಿ",
      compare: "Book",
      continue: "ಇದೇ ಪ್ರಯಾಣ ಮುಂದುವರಿಸಿ",
      findAlternatives: "ಬೇರೆ ಆಯ್ಕೆ ಹುಡುಕಿ",
      help: "Guide",
      journey: "Trip",
      login: "Login",
      operator: "ಡೆಮೋ ops",
      pay: "Pay",
      plan: "Search",
      reconcile: "ಬುಕಿಂಗ್ ಪರಿಶೀಲಿಸಿ",
      refund: "Help",
      search: "ರೈಲು ಹುಡುಕಿ",
      simulateDelay: "4ಗಂ 10ನಿ ವಿಳಂಬ ತೋರಿಸಿ",
      timeout: "ಬ್ಯಾಂಕ್ timeout ತೋರಿಸಿ",
    },
    header: {
      tagline: "IRCTC booking revamp",
      statusIdle: "Revamp concept",
      statusMock: "Mock data only",
      statusDelay: "Delay active",
      language: "ಭಾಷೆ",
    },
    auth: {
      account: "Account",
      create: "IRCTC account ರಚಿಸಿ",
      demoUser: "Demo traveller",
      guest: "Demo ಗಾಗಿ login ಇಲ್ಲದೆ ಮುಂದುವರಿಸಿ",
      password: "Password ಅಥವಾ OTP",
      remember: "ಈ device ನಲ್ಲಿ signed in ಇರಲಿ",
      secure: [
        "Saved passengers",
        "PNR ಮತ್ತು refund alerts",
        "Faster checkout",
      ],
      signedIn: "Signed in",
      submit: "Sign in",
      title: "IRCTC ಗೆ sign in ಮಾಡಿ",
      userId: "Mobile number ಅಥವಾ user ID",
      body: "Real IRCTC checkout ಮುಂಚೆ login ಕೇಳುತ್ತದೆ. ಈ revamp ನಲ್ಲಿ search open ಆಗಿರುತ್ತದೆ, booking ಮುಂಚೆ account access ಸ್ಪಷ್ಟವಾಗುತ್ತದೆ.",
    },
    onboarding: {
      eyebrow: "IRCTC OneJourney ಗೆ ಸ್ವಾಗತ",
      title: "ಮೂರು steps ನಲ್ಲಿ train booking.",
      body: "Search, train ಆಯ್ಕೆ ಮಾಡಿ, ಒಮ್ಮೆ checkout. Help ಬೇಕಾದಾಗ ಮಾತ್ರ.",
      languageTitle: "ನಿಮ್ಮ ಭಾಷೆಯಿಂದ ಶುರು ಮಾಡಿ",
      personaTitle: "ಈ ಪ್ರಯಾಣ ಯಾರಿಗಾಗಿ?",
      cta: "Start",
      skip: "Skip",
      steps: ["Route search", "Train ಆಯ್ಕೆ", "ಒಮ್ಮೆ checkout"],
      assurances: [
        "Live booking ಇಲ್ಲ",
        "IRCTC-style revamp",
        "Kannada ಮತ್ತು Hindi",
        "Refund help",
      ],
    },
    personas: {
      family: {
        title: "ಕುಟುಂಬ ಅಥವಾ ಪೋಷಕರು",
        body: "ನೇರ train ಮತ್ತು berth clarity.",
      },
      firstTimer: {
        title: "ಮೊದಲ ರೈಲು ಪ್ರಯಾಣ",
        body: "ಸರಳ ಪದಗಳು.",
      },
      urgent: {
        title: "ಮುಖ್ಯ connection",
        body: "Safe timing ಮೊದಲು.",
      },
      student: {
        title: "Budget traveller",
        body: "ಕಡಿಮೆ fare ಮೊದಲು.",
      },
    },
    plan: {
      eyebrow: "Search",
      title: "ಎಲ್ಲಿ ಹೋಗಬೇಕು?",
      body: "Route, date ಮತ್ತು ಒಂದು ಚಿಕ್ಕ trip need ಹಾಕಿ.",
      intentLabel: "Trip need",
      from: "ಇಂದ",
      to: "ಗೆ",
      date: "ದಿನಾಂಕ",
      passengers: "ಪ್ರಯಾಣಿಕರು",
      savedPassengers: "saved",
      journeyMapTitle: "ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ",
      imageLabel: "ಮುಂದಿನ ಪ್ರಯಾಣ",
      pnrLater: "Checkout ನಂತರ PNR",
      termsTitle: "Rail terms",
    },
    lifecycle: ["Search", "Book", "Checkout", "Trip", "Help"],
    compare: {
      eyebrow: "Book",
      title: "Train ಆಯ್ಕೆ ಮಾಡಿ.",
      bestMatch: "Best match",
      body: "Timing, availability ಮತ್ತು fare ಒಂದೇ ಜಾಗದಲ್ಲಿ.",
      ranked: "ನಿಮ್ಮ need ಗೆ best match.",
      needMatched: "Need",
      availabilityShown: "Classes",
      acrossClasses: "Classes across",
      recommended: "Best match",
      option: "ಆಯ್ಕೆ",
      reliability: "reliability",
      classHelp: "Availability terms",
    },
    booking: {
      eyebrow: "Checkout",
      title: "Checkout.",
      body: "Passengers, fare ಮತ್ತು payment review ಮಾಡಿ.",
      passengers: "ಪ್ರಯಾಣಿಕರು",
      fareReview: "Fare review",
      saved: "Saved",
      notice: "Berth choice request. Final berth booking ನಂತರ.",
      ticketFare: "Ticket fare",
      reservation: "Reservation charges",
      platform: "Platform ಮತ್ತು payment fee",
      total: "Total payable",
      paymentAlertTitle: "Bank payment approve ಮಾಡಿದೆ.",
      paymentAlertBody: "ಮತ್ತೆ pay ಮಾಡಬೇಡಿ. Ticket status check ಆಗುತ್ತಿದೆ.",
    },
    hub: {
      eyebrow: "ನನ್ನ ಪ್ರಯಾಣ",
      title: "New Delhi ರಿಂದ Varanasi",
      body: "Booking ನಂತರ ticket ಒಂದು living journey hub ಆಗುತ್ತದೆ; separate PNR, cancellation ಮತ್ತು support tools ನಲ್ಲಿ ಕಳೆದುಹೋಗುವುದಿಲ್ಲ.",
      confirmed: "Confirmed ticket",
      beforeLeave: "ಹೊರಡುವ ಮುಂಚೆ",
      liveStatus: "Live status",
      onTime: "ಸಮಯಕ್ಕೆ",
      noDelay: "ವಿಳಂಬ ಇಲ್ಲ",
      late: "ವಿಳಂಬವಾಗಿ ಸಾಗುತ್ತಿದೆ",
      checklist: [
        "18:00ಕ್ಕೆ New Delhi ತಲುಪಿ.",
        "ಪ್ರತಿ passenger ಗಾಗಿ accepted photo ID ತೆಗೆದುಕೊಳ್ಳಿ.",
        "Platform available ಆದಾಗ ಇಲ್ಲಿ ಕಾಣುತ್ತದೆ.",
      ],
      disruptionTitle: "ನಿಮ್ಮ connection ಈಗ feasible ಅಲ್ಲ",
      disruptionBody:
        "Expected arrival ಈಗ {arrival}. Connecting train {connection}ಕ್ಕೆ ಹೊರಡುತ್ತದೆ, ಆದ್ದರಿಂದ OneJourney impact ಮತ್ತು next choices ತೋರಿಸುತ್ತದೆ.",
    },
    resolution: {
      eyebrow: "ಪರಿಹಾರ",
      title: "Refund route review ಮಾಡಿ",
      caseTitle: "Refund case RF-2048",
      body: "Policy ಮರೆಮಾಡುವುದು ಗುರಿ ಅಲ್ಲ. Rule-heavy path ಅನ್ನು ownership, deadlines, evidence ಮತ್ತು next action ಆಗಿ translate ಮಾಡುವುದು ಗುರಿ.",
      current: "Current situation",
      submit: "TDR claim submit ಮಾಡಿ",
      openOps: "Operator view ತೆರೆಯಿರಿ",
      newArrival: "New arrival",
      connection: "Connection",
      missedRisk: "Missed risk detected",
      owner: "Current owner",
      nextAction: "ನಿಮ್ಮ next action",
      nothing: "File ಮಾಡಿದ ನಂತರ ಏನೂ ಇಲ್ಲ",
    },
    ops: {
      eyebrow: "ಡೆಮೋ ops",
      title: "Refund ಮತ್ತು disruption control room",
      body: "Mocked backend handoff: payment reconciliation, train-event processing, TDR routing ಮತ್ತು concerned-railway ownership.",
      queue: "Queue item",
      noClaim: "ಇನ್ನೂ claim filed ಇಲ್ಲ",
      chain: "Mock service chain",
    },
    help: {
      close: "ಸಹಾಯ ಮುಚ್ಚಿ",
      title: "ಇದರ ಅರ್ಥ",
    },
  },
} as const;

const helpContent: Record<
  Language,
  Record<HelpTopic, { title: string; body: string }>
> = {
  en: {
    pnr: {
      title: "PNR",
      body: "Your ticket record number. Use it to check ticket status, coach, berth, cancellation and refund updates.",
    },
    cnf: {
      title: "CNF",
      body: "Confirmed. A seat or berth has been allotted for the passenger.",
    },
    rac: {
      title: "RAC",
      body: "Reservation Against Cancellation. You can board, but the berth may be shared until it converts to confirmed.",
    },
    wl: {
      title: "WL",
      body: "Waitlist. You do not have a confirmed seat yet. Rules depend on ticket type and chart status.",
    },
    chart: {
      title: "Chart prepared",
      body: "The final passenger chart is made close to departure. After this, status and refund paths can change.",
    },
    tdr: {
      title: "TDR",
      body: "Ticket Deposit Receipt. File it for rule-based refund cases such as major delay or travel not undertaken.",
    },
    terms: {
      title: "Rail terms",
      body: "RAC, WL, Chart and TDR explained.",
    },
    boarding: {
      title: "Boarding point",
      body: "The station where you board this train. It can differ from the journey origin on some tickets.",
    },
    berth: {
      title: "Berth preference",
      body: "A request such as lower berth. The reservation system decides final allotment, so it is not guaranteed.",
    },
    payment: {
      title: "Payment pending",
      body: "The bank may approve money before the ticket is created. Wait for reconciliation before paying again.",
    },
  },
  hi: {
    pnr: {
      title: "PNR",
      body: "आपके ticket record का number. Status, coach, berth, cancellation और refund updates देखने के लिए इस्तेमाल होता है।",
    },
    cnf: {
      title: "CNF",
      body: "Confirmed. Passenger को seat या berth allot हो चुकी है।",
    },
    rac: {
      title: "RAC",
      body: "Reservation Against Cancellation. आप board कर सकते हैं, पर berth shared हो सकती है जब तक confirm न हो।",
    },
    wl: {
      title: "WL",
      body: "Waitlist. अभी confirmed seat नहीं है। Rules ticket type और chart status पर depend करते हैं।",
    },
    chart: {
      title: "Chart prepared",
      body: "Departure के करीब final passenger chart बनता है। इसके बाद status और refund path बदल सकते हैं।",
    },
    tdr: {
      title: "TDR",
      body: "Ticket Deposit Receipt. बड़ी delay या travel not undertaken जैसे rule-based refund cases में file किया जाता है।",
    },
    terms: {
      title: "Rail terms",
      body: "RAC, WL, Chart और TDR समझें।",
    },
    boarding: {
      title: "Boarding point",
      body: "जहां से आप train board करेंगे। कुछ tickets में यह journey origin से अलग हो सकता है।",
    },
    berth: {
      title: "Berth preference",
      body: "Lower berth जैसी request. Final allotment reservation system करता है, guarantee नहीं होती।",
    },
    payment: {
      title: "Payment pending",
      body: "Bank पैसा approve कर सकता है, ticket बनने से पहले. दोबारा pay करने से पहले reconciliation का wait करें।",
    },
  },
  kn: {
    pnr: {
      title: "PNR",
      body: "ನಿಮ್ಮ ticket record number. Status, coach, berth, cancellation ಮತ್ತು refund updates ನೋಡಲು ಬಳಸುತ್ತದೆ.",
    },
    cnf: {
      title: "CNF",
      body: "Confirmed. Passenger ಗೆ seat ಅಥವಾ berth allot ಆಗಿದೆ.",
    },
    rac: {
      title: "RAC",
      body: "Reservation Against Cancellation. ನೀವು board ಮಾಡಬಹುದು, ಆದರೆ berth confirm ಆಗುವವರೆಗೆ shared ಆಗಿರಬಹುದು.",
    },
    wl: {
      title: "WL",
      body: "Waitlist. ಇನ್ನೂ confirmed seat ಇಲ್ಲ. Rules ticket type ಮತ್ತು chart status ಮೇಲೆ depend ಆಗುತ್ತವೆ.",
    },
    chart: {
      title: "Chart prepared",
      body: "Departure ಹತ್ತಿರ final passenger chart ಸಿದ್ಧವಾಗುತ್ತದೆ. ನಂತರ status ಮತ್ತು refund path ಬದಲಾಗಬಹುದು.",
    },
    tdr: {
      title: "TDR",
      body: "Ticket Deposit Receipt. Major delay ಅಥವಾ travel not undertaken cases ಗೆ refund request file ಮಾಡಲು ಬಳಸುತ್ತದೆ.",
    },
    terms: {
      title: "Rail terms",
      body: "RAC, WL, Chart ಮತ್ತು TDR ತಿಳಿದುಕೊಳ್ಳಿ.",
    },
    boarding: {
      title: "Boarding point",
      body: "ನೀವು train board ಮಾಡುವ station. ಕೆಲವು tickets ನಲ್ಲಿ journey origin ಗಿಂತ ಬೇರೆ ಇರಬಹುದು.",
    },
    berth: {
      title: "Berth preference",
      body: "Lower berth ಹಾಗಿನ request. Final allotment reservation system ಮಾಡುತ್ತದೆ, guarantee ಅಲ್ಲ.",
    },
    payment: {
      title: "Payment pending",
      body: "Bank money approve ಮಾಡಿದರೂ ticket ಇನ್ನೂ create ಆಗಿರದಿರಬಹುದು. ಮತ್ತೆ pay ಮಾಡುವ ಮುಂಚೆ wait ಮಾಡಿ.",
    },
  },
};

const serviceChain = [
  "Search availability",
  "Reservation engine",
  "Payment reconciliation",
  "Train-running feed",
  "Refund workflow",
  "Concerned railway",
];

const experienceCopy = {
  en: {
    common: {
      bookingReady: "Ready for checkout",
      detectedNeed: "Detected from your note",
      route: "Route",
      passengers: "Passengers",
      next: "Next",
      saved: "3 saved",
    },
    mobile: {
      search: "Search",
      book: "Book",
      trip: "Trip",
      help: "Help",
    },
    compare: {
      classCta: "Pick class to review fare",
      pnrPromise:
        "PNR, charting and refund status stay together after payment.",
      reliability: "on-time score",
      departs: "Departs",
      arrives: "Arrives",
      duration: "Duration",
      selectClass: "Select class",
      available: "Confirmed seats likely",
      risk: "Check before paying",
    },
    booking: {
      selected: "Selected train",
      pnrAfter: "PNR after payment",
      contactReady: "Primary contact ready",
      paymentTitle: "Choose payment",
      upi: "UPI",
      upiBody: "Fastest for most travellers",
      card: "Card",
      cardBody: "OTP and bank retry supported",
      netbanking: "Netbanking",
      netbankingBody: "Status reconciles automatically",
      reassurance: [
        "Fare held for this review",
        "One payment attempt at a time",
        "Refund path shown if booking fails",
      ],
    },
    hub: {
      status: "Ticket status",
      chart: "Charting",
      chartBody: "Coach and berth can still update before departure.",
      share: "Share with family",
      shareBody: "PNR, coach and platform in one clean link.",
      platform: "Platform",
      platformBody: "Appears when railway feed publishes it.",
    },
    resolution: {
      pathTitle: "Refund path",
      eligibility: "Eligibility",
      eligibilityBody: "Delay and connection risk checked against PNR context.",
      evidence: "Evidence",
      evidenceBody: "Train-running event and passenger choice captured.",
      owner: "Owner",
      ownerBody:
        "Concerned railway takes the final call after IRCTC routes it.",
    },
  },
  hi: {
    common: {
      bookingReady: "Checkout ready",
      detectedNeed: "आपके note से समझा",
      route: "Route",
      passengers: "Passengers",
      next: "Next",
      saved: "3 saved",
    },
    mobile: {
      search: "Search",
      book: "Book",
      trip: "Trip",
      help: "Help",
    },
    compare: {
      classCta: "Fare review के लिए class चुनें",
      pnrPromise: "Payment के बाद PNR, charting और refund status साथ रहेंगे.",
      reliability: "on-time score",
      departs: "Depart",
      arrives: "Arrive",
      duration: "Duration",
      selectClass: "Class चुनें",
      available: "Confirmed seats likely",
      risk: "Pay करने से पहले check करें",
    },
    booking: {
      selected: "Selected train",
      pnrAfter: "Payment के बाद PNR",
      contactReady: "Primary contact ready",
      paymentTitle: "Payment चुनें",
      upi: "UPI",
      upiBody: "ज्यादातर travellers के लिए fastest",
      card: "Card",
      cardBody: "OTP और bank retry supported",
      netbanking: "Netbanking",
      netbankingBody: "Status automatically reconcile होगा",
      reassurance: [
        "Fare इस review के लिए held",
        "एक बार में एक payment attempt",
        "Booking fail हो तो refund path shown",
      ],
    },
    hub: {
      status: "Ticket status",
      chart: "Charting",
      chartBody: "Departure से पहले coach और berth update हो सकते हैं.",
      share: "Family को share करें",
      shareBody: "PNR, coach और platform एक clean link में.",
      platform: "Platform",
      platformBody: "Railway feed publish करते ही दिखेगा.",
    },
    resolution: {
      pathTitle: "Refund path",
      eligibility: "Eligibility",
      eligibilityBody: "Delay और connection risk PNR context से checked.",
      evidence: "Evidence",
      evidenceBody: "Train-running event और passenger choice captured.",
      owner: "Owner",
      ownerBody: "IRCTC route करने के बाद final call concerned railway का.",
    },
  },
  kn: {
    common: {
      bookingReady: "Checkout ready",
      detectedNeed: "ನಿಮ್ಮ note ನಿಂದ ಗುರುತಿಸಿದೆ",
      route: "Route",
      passengers: "Passengers",
      next: "Next",
      saved: "3 saved",
    },
    mobile: {
      search: "Search",
      book: "Book",
      trip: "Trip",
      help: "Help",
    },
    compare: {
      classCta: "Fare review ಗೆ class ಆಯ್ಕೆ ಮಾಡಿ",
      pnrPromise:
        "Payment ನಂತರ PNR, charting ಮತ್ತು refund status ಒಂದೇ ಜಾಗದಲ್ಲಿ.",
      reliability: "on-time score",
      departs: "Depart",
      arrives: "Arrive",
      duration: "Duration",
      selectClass: "Class ಆಯ್ಕೆ",
      available: "Confirmed seats likely",
      risk: "Pay ಮುಂಚೆ check ಮಾಡಿ",
    },
    booking: {
      selected: "Selected train",
      pnrAfter: "Payment ನಂತರ PNR",
      contactReady: "Primary contact ready",
      paymentTitle: "Payment ಆಯ್ಕೆ",
      upi: "UPI",
      upiBody: "ಹೆಚ್ಚಿನ travellers ಗೆ fastest",
      card: "Card",
      cardBody: "OTP ಮತ್ತು bank retry supported",
      netbanking: "Netbanking",
      netbankingBody: "Status automatically reconcile ಆಗುತ್ತದೆ",
      reassurance: [
        "Fare ಈ review ಗಾಗಿ held",
        "ಒಮ್ಮೆ ಒಂದು payment attempt",
        "Booking fail ಆದರೆ refund path shown",
      ],
    },
    hub: {
      status: "Ticket status",
      chart: "Charting",
      chartBody: "Departure ಮುಂಚೆ coach ಮತ್ತು berth update ಆಗಬಹುದು.",
      share: "Family ಗೆ share ಮಾಡಿ",
      shareBody: "PNR, coach ಮತ್ತು platform ಒಂದೇ clean link ನಲ್ಲಿ.",
      platform: "Platform",
      platformBody: "Railway feed publish ಆದಾಗ ಇಲ್ಲಿ ಕಾಣುತ್ತದೆ.",
    },
    resolution: {
      pathTitle: "Refund path",
      eligibility: "Eligibility",
      eligibilityBody: "Delay ಮತ್ತು connection risk PNR context ಜೊತೆ checked.",
      evidence: "Evidence",
      evidenceBody: "Train-running event ಮತ್ತು passenger choice captured.",
      owner: "Owner",
      ownerBody: "IRCTC route ಮಾಡಿದ ಮೇಲೆ final call concerned railway.",
    },
  },
} as const;

function isLanguage(value: string | null): value is Language {
  return value === "en" || value === "hi" || value === "kn";
}

function isPresetNeed(value: string) {
  return allPresetNeeds.includes(value);
}

function getStatusTopic(status: string): HelpTopic {
  if (status.startsWith("RAC")) {
    return "rac";
  }

  if (status.startsWith("WL")) {
    return "wl";
  }

  return "cnf";
}

function getAvailabilityTone(status: string) {
  if (status.startsWith("WL")) {
    return styles.classButtonRisk;
  }

  if (status.startsWith("RAC")) {
    return styles.classButtonCaution;
  }

  return styles.classButtonGood;
}

export function OneJourneyApp() {
  const [view, setView] = useState<View>("plan");
  const [language, setLanguageState] = useState<Language>("en");
  const [persona, setPersona] = useState<PersonaId>("family");
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [showLogin, setShowLogin] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [activeHelp, setActiveHelp] = useState<HelpTopic | null>(null);
  const [need, setNeed] = useState(personaNeeds.en.family);
  const [from, setFrom] = useState("New Delhi");
  const [to, setTo] = useState("Varanasi");
  const [date, setDate] = useState("21 Aug 2026");
  const [selectedTrainId, setSelectedTrainId] = useState(trainOptions[0].id);
  const [selectedClass, setSelectedClass] =
    useState<ClassAvailability["code"]>("3A");
  const [paymentState, setPaymentState] = useState<PaymentState>("IDLE");
  const [delayMinutes, setDelayMinutes] = useState(0);
  const [claimSubmitted, setClaimSubmitted] = useState(false);
  const [searched, setSearched] = useState(false);
  const [openTicketNumber, setOpenTicketNumber] = useState<string | null>(null);
  const [ticketBackView, setTicketBackView] = useState<View>("plan");

  const t = content[language];
  const preferences = useMemo(() => parseTravelNeed(need), [need]);
  const rankedTrains = useMemo(() => rankTrains(preferences), [preferences]);
  const selectedTrain =
    rankedTrains.find((train) => train.id === selectedTrainId) ??
    rankedTrains[0]!;
  const selectedClassOption =
    selectedTrain.classes.find((item) => item.code === selectedClass) ??
    selectedTrain.classes[0];
  const fare = totalFare(selectedTrain, selectedClassOption.code);
  const impact = disruptionImpact(delayMinutes);
  const timeline = refundTimeline(claimSubmitted);
  const tickets: TicketSummary[] = [
    ...(searched
      ? [
          {
            number: liveTicketNumber,
            status: liveTicketStatus(paymentState),
            from,
            to,
            date,
            train: selectedTrain.name,
            trainNumber: selectedTrain.number,
            classCode: selectedClassOption.code,
            passengers: savedPassengers.length,
            fare: fare.total,
            quota: "general" as const,
          },
        ]
      : []),
    ...sampleTickets,
  ];
  const openTicket = tickets.find(
    (ticket) => ticket.number === openTicketNumber,
  );

  function showTicket(number: string) {
    if (view !== "ticket") {
      setTicketBackView(view);
    }

    setOpenTicketNumber(number);
    setView("ticket");
  }

  useEffect(() => {
    const savedLanguage = window.localStorage.getItem("onejourney-language");
    const seenOnboarding = window.localStorage.getItem(
      "onejourney-onboarding-seen",
    );

    if (isLanguage(savedLanguage)) {
      setLanguageState(savedLanguage);
      setNeed(personaNeeds[savedLanguage].family);
    }

    if (seenOnboarding === "true") {
      setShowOnboarding(false);
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem("onejourney-language", language);
  }, [language]);

  useEffect(() => {
    window.scrollTo({ left: 0, top: 0 });
  }, [view]);

  function setLanguage(nextLanguage: Language) {
    setLanguageState(nextLanguage);

    if (isPresetNeed(need)) {
      setNeed(personaNeeds[nextLanguage][persona]);
    }
  }

  function choosePersona(nextPersona: PersonaId) {
    setPersona(nextPersona);
    setNeed(personaNeeds[language][nextPersona]);
  }

  function finishOnboarding() {
    setNeed(personaNeeds[language][persona]);
    setShowOnboarding(false);
    window.localStorage.setItem("onejourney-onboarding-seen", "true");
    setView("plan");
  }

  function startBooking(
    train: RankedTrain,
    classCode: ClassAvailability["code"],
  ) {
    setSelectedTrainId(train.id);
    setSelectedClass(classCode);
    setPaymentState("IDLE");
    setView("booking");
  }

  function confirmBooking() {
    setPaymentState("BOOKING_CONFIRMED");
    setView("hub");
  }

  function simulateTimeout() {
    setPaymentState("BOOKING_PENDING");
  }

  function reconcileBooking() {
    setPaymentState("BOOKING_CONFIRMED");
    setView("hub");
  }

  function simulateDelay() {
    setDelayMinutes(250);
  }

  return (
    <div
      className={styles.product}
      data-view={view}
      data-lang={language}
      data-testid="onejourney-app"
    >
      <header className={styles.siteHeader}>
        <div className={styles.headerInner}>
          <button
            aria-label="Go to IRCTC OneJourney search"
            className={styles.logoButton}
            onClick={() => setView("plan")}
            type="button"
          >
            <span className={styles.logoMark}>
              <IrctcLogoMark />
            </span>
            <span className={styles.logoText}>
              <strong>
                <span className={styles.irctcWord}>IRCTC</span>
                <span className={styles.productWord}>OneJourney</span>
              </strong>
              <span className={styles.logoTagline}>{t.header.tagline}</span>
            </span>
          </button>

          <nav className={styles.nav} aria-label="Product sections">
            <NavButton active={view === "plan"} onClick={() => setView("plan")}>
              {t.actions.plan}
            </NavButton>
            <NavButton
              active={view === "compare" || view === "booking"}
              onClick={() => setView("compare")}
            >
              {t.actions.compare}
            </NavButton>
            <NavButton active={view === "hub"} onClick={() => setView("hub")}>
              {t.actions.journey}
            </NavButton>
            <NavButton
              active={view === "resolution"}
              onClick={() => setView("resolution")}
            >
              {t.actions.refund}
            </NavButton>
            <NavButton active={view === "ops"} onClick={() => setView("ops")}>
              {t.actions.backOffice}
            </NavButton>
          </nav>

          <div className={styles.headerActions}>
            <LanguageSwitch
              compact
              language={language}
              onChange={setLanguage}
            />
            <button
              aria-label={
                isSignedIn ? t.auth.signedIn : "Login to IRCTC OneJourney"
              }
              className={`${styles.loginButton} ${
                isSignedIn ? styles.loginButtonSignedIn : ""
              }`}
              onClick={() => setShowLogin(true)}
              type="button"
            >
              <UserIcon />
              <span>{isSignedIn ? t.auth.account : t.actions.login}</span>
            </button>
            <button
              className={styles.guideButton}
              onClick={() => setShowOnboarding(true)}
              type="button"
            >
              {t.actions.help}
            </button>
          </div>
        </div>

        <div className={styles.searchBar} aria-label="Current trip search">
          <button
            className={styles.mobileSearchPill}
            onClick={() => setView("plan")}
          >
            <span>
              {from} to {to}
            </span>
            <strong>
              {date} · {savedPassengers.length} {t.plan.savedPassengers}
            </strong>
          </button>
          <button
            className={styles.searchField}
            onClick={() => setView("plan")}
          >
            <span>{t.plan.from}</span>
            <strong>{from}</strong>
          </button>
          <button
            className={styles.searchField}
            onClick={() => setView("plan")}
          >
            <span>{t.plan.to}</span>
            <strong>{to}</strong>
          </button>
          <button
            className={styles.searchField}
            onClick={() => setView("plan")}
          >
            <span>{t.plan.date}</span>
            <strong>{date}</strong>
          </button>
          <button
            className={styles.searchField}
            onClick={() => setView("plan")}
          >
            <span>{t.plan.passengers}</span>
            <strong>
              {savedPassengers.length} {t.plan.savedPassengers}
            </strong>
          </button>
          <button
            aria-label={`${t.actions.search} shortcut`}
            className={styles.searchAction}
            onClick={() => setView("compare")}
          >
            <span className={styles.searchActionLabel}>{t.actions.search}</span>
          </button>
        </div>
      </header>

      <main className={styles.main}>
        {view === "plan" && (
          <PlanScreen
            date={date}
            from={from}
            language={language}
            need={need}
            preferences={preferences}
            setDate={setDate}
            setFrom={setFrom}
            setNeed={setNeed}
            setTo={setTo}
            to={to}
            onFind={() => {
              setSearched(true);
              setView("compare");
            }}
            onGuide={() => setShowOnboarding(true)}
            onHelp={setActiveHelp}
          />
        )}

        {view === "compare" && (
          <CompareScreen
            date={date}
            from={from}
            language={language}
            preferences={preferences}
            rankedTrains={rankedTrains}
            setDate={setDate}
            to={to}
            onBook={startBooking}
            onHelp={setActiveHelp}
          />
        )}

        {view === "booking" && (
          <BookingScreen
            fare={fare}
            language={language}
            paymentState={paymentState}
            selectedClass={selectedClassOption}
            selectedTrain={selectedTrain}
            onConfirm={confirmBooking}
            onHelp={setActiveHelp}
            onReconcile={reconcileBooking}
            onTimeout={simulateTimeout}
          />
        )}

        {view === "hub" && (
          <JourneyHub
            delayMinutes={delayMinutes}
            impact={impact}
            language={language}
            selectedClass={selectedClassOption}
            selectedTrain={selectedTrain}
            onDelay={simulateDelay}
            onHelp={setActiveHelp}
            onResolution={() => setView("resolution")}
          />
        )}

        {view === "resolution" && (
          <ResolutionScreen
            claimSubmitted={claimSubmitted}
            impact={impact}
            language={language}
            selectedTrain={selectedTrain}
            timeline={timeline}
            onHelp={setActiveHelp}
            onOps={() => setView("ops")}
            onSubmitClaim={() => setClaimSubmitted(true)}
          />
        )}

        {view === "ticket" && openTicket && (
          <TicketDetails
            language={language}
            ticket={openTicket}
            onBack={() => setView(ticketBackView)}
          />
        )}

        {view === "ops" && (
          <OperatorScreen
            claimSubmitted={claimSubmitted}
            delayMinutes={delayMinutes}
            impact={impact}
            language={language}
            selectedTrain={selectedTrain}
            timeline={timeline}
          />
        )}
      </main>

      <TicketTracker
        language={language}
        tickets={tickets}
        onOpen={showTicket}
      />

      <MobileBottomNav
        language={language}
        view={view}
        onNavigate={(nextView) => setView(nextView)}
      />

      {showOnboarding && (
        <OnboardingDialog
          language={language}
          persona={persona}
          onChoosePersona={choosePersona}
          onClose={() => setShowOnboarding(false)}
          onLanguage={setLanguage}
          onStart={finishOnboarding}
        />
      )}

      <HelpSheet
        language={language}
        topic={activeHelp}
        onClose={() => setActiveHelp(null)}
      />

      {showLogin && (
        <LoginSheet
          isSignedIn={isSignedIn}
          language={language}
          onClose={() => setShowLogin(false)}
          onSignIn={() => {
            setIsSignedIn(true);
            setShowLogin(false);
          }}
        />
      )}
    </div>
  );
}

function IrctcLogoMark() {
  return (
    <svg
      aria-hidden="true"
      className={styles.irctcLogoSvg}
      focusable="false"
      viewBox="0 0 118 72"
    >
      <g filter="url(#logoShadow)">
        <circle cx="34" cy="36" fill="#e21d2f" r="31" />
        <circle
          cx="34"
          cy="36"
          fill="none"
          r="25"
          stroke="#ffffff"
          strokeDasharray="2.5 3.5"
          strokeWidth="2"
        />
        <path
          d="M20 31h28l-7-7m7 17H20l7 7"
          fill="none"
          stroke="#ffffff"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="4"
        />
        <circle
          cx="34"
          cy="36"
          fill="none"
          r="9"
          stroke="#ffffff"
          strokeWidth="4"
        />
        <path
          d="M34 20v8m0 16v8M18 36h8m16 0h8M23 25l6 6m10 10 6 6m0-22-6 6M29 41l-6 6"
          stroke="#ffffff"
          strokeLinecap="round"
          strokeWidth="2"
        />
      </g>
      <g filter="url(#logoShadow)">
        <circle cx="82" cy="36" fill="#ffffff" r="31" />
        <circle cx="82" cy="36" fill="none" r="30" stroke="#e5e7eb" />
        <path
          d="M66 28c6-7 16-10 26-6"
          fill="none"
          stroke="#213d77"
          strokeLinecap="round"
          strokeWidth="5"
        />
        <path
          d="M98 44c-6 7-17 10-27 6"
          fill="none"
          stroke="#213d77"
          strokeLinecap="round"
          strokeWidth="5"
        />
        <path
          d="M70 46c-3-3-5-6-5-10 0-6 5-11 11-11h12"
          fill="none"
          stroke="#f58220"
          strokeLinecap="round"
          strokeWidth="4"
        />
        <path
          d="M92 25h-9m9 0-5-5m5 5-5 5M72 47h9m-9 0 5-5m-5 5 5 5"
          fill="none"
          stroke="#213d77"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="3"
        />
        <text
          fill="#213d77"
          fontSize="9"
          fontWeight="900"
          letterSpacing=".2"
          textAnchor="middle"
          x="82"
          y="42"
        >
          IRCTC
        </text>
      </g>
      <defs>
        <filter
          colorInterpolationFilters="sRGB"
          filterUnits="userSpaceOnUse"
          height="72"
          id="logoShadow"
          width="118"
          x="0"
          y="0"
        >
          <feDropShadow
            dx="0"
            dy="5"
            floodColor="#213d77"
            floodOpacity=".16"
            stdDeviation="5"
          />
        </filter>
      </defs>
    </svg>
  );
}

function UserIcon() {
  return (
    <svg
      aria-hidden="true"
      className={styles.userIcon}
      focusable="false"
      viewBox="0 0 20 20"
    >
      <path
        d="M10 10.2a3.7 3.7 0 1 0 0-7.4 3.7 3.7 0 0 0 0 7.4Zm-6.4 6.3c.7-3.1 3.1-4.8 6.4-4.8s5.7 1.7 6.4 4.8"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function LanguageSwitch({
  compact,
  language,
  onChange,
}: {
  compact?: boolean;
  language: Language;
  onChange: (language: Language) => void;
}) {
  return (
    <div
      aria-label={content[language].header.language}
      className={`${styles.languageSwitch} ${
        compact ? styles.languageSwitchCompact : ""
      }`}
      role="group"
    >
      {languageOptions.map((option) => (
        <button
          aria-pressed={language === option.code}
          className={`${styles.languageButton} ${
            language === option.code ? styles.languageButtonActive : ""
          }`}
          key={option.code}
          onClick={() => onChange(option.code)}
        >
          {compact ? option.shortLabel : option.label}
        </button>
      ))}
    </div>
  );
}

function OnboardingDialog({
  language,
  persona,
  onChoosePersona,
  onClose,
  onLanguage,
  onStart,
}: {
  language: Language;
  persona: PersonaId;
  onChoosePersona: (persona: PersonaId) => void;
  onClose: () => void;
  onLanguage: (language: Language) => void;
  onStart: () => void;
}) {
  const t = content[language];
  const personas = t.personas;

  return (
    <div className={styles.onboardingBackdrop}>
      <section
        aria-labelledby="onboarding-title"
        aria-modal="true"
        className={styles.onboardingPanel}
        role="dialog"
      >
        <div className={styles.onboardingTop}>
          <span className={styles.eyebrow}>{t.onboarding.eyebrow}</span>
          <button className={styles.closeButton} onClick={onClose}>
            {t.onboarding.skip}
          </button>
        </div>

        <div className={styles.onboardingBody}>
          <div>
            <h2 id="onboarding-title">{t.onboarding.title}</h2>
            <p>{t.onboarding.body}</p>
          </div>

          <div className={styles.languageBlock}>
            <strong>{t.onboarding.languageTitle}</strong>
            <LanguageSwitch language={language} onChange={onLanguage} />
          </div>
        </div>

        <div className={styles.onboardingSteps} aria-label="Journey steps">
          {t.onboarding.steps.map((step, index) => (
            <div className={styles.onboardingStep} key={step}>
              <span>{index + 1}</span>
              <p>{step}</p>
            </div>
          ))}
        </div>

        <div>
          <div className={styles.sectionTitleRow}>
            <h3>{t.onboarding.personaTitle}</h3>
          </div>
          <div className={styles.personaGrid}>
            {(Object.keys(personas) as PersonaId[]).map((personaId) => (
              <button
                aria-pressed={persona === personaId}
                className={`${styles.personaButton} ${
                  persona === personaId ? styles.personaButtonActive : ""
                }`}
                key={personaId}
                onClick={() => onChoosePersona(personaId)}
              >
                <strong>{personas[personaId].title}</strong>
                <span>{personas[personaId].body}</span>
              </button>
            ))}
          </div>
        </div>

        <div className={styles.assuranceGrid}>
          {t.onboarding.assurances.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>

        <div className={styles.onboardingFooter}>
          <button className={styles.primary} onClick={onStart}>
            {t.onboarding.cta}
          </button>
        </div>
      </section>
    </div>
  );
}

function NavButton({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      className={`${styles.navButton} ${active ? styles.navButtonActive : ""}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

type TicketCopy = {
  title: string;
  open: string;
  close: string;
  ticket: string;
  empty: string;
  back: string;
  details: string;
  journeyStatus: string;
  status: Record<TicketStatus, string>;
  statusNote: Record<TicketStatus, string>;
  steps: Record<JourneyStepId, string>;
  quota: Record<TicketSummary["quota"], string>;
  facts: {
    from: string;
    to: string;
    date: string;
    train: string;
    class: string;
    passengers: string;
    quota: string;
    fare: string;
    waitlist: string;
    refund: string;
  };
};

const ticketCopy: Record<Language, TicketCopy> = {
  en: {
    title: "My tickets",
    open: "Open my tickets",
    close: "Close my tickets",
    ticket: "Ticket",
    empty: "No tickets yet",
    back: "Back",
    details: "Ticket details",
    journeyStatus: "Journey status",
    status: {
      progress: "In progress",
      hold: "On hold",
      waitlist: "Waiting list",
      confirmed: "Confirmed",
      completed: "Journey completed",
      refund: "Waiting for refund",
      cancelled: "Cancelled",
    },
    statusNote: {
      progress: "Booking has started. Choose a class and pay to reserve seats.",
      hold: "The bank has taken the payment but the booking is not confirmed yet. Do not pay again.",
      waitlist:
        "You are on the waiting list. Seats are confirmed as others cancel.",
      confirmed: "Your seats are confirmed. Have a good journey.",
      completed: "This journey is complete. Thank you for travelling with us.",
      refund: "This ticket was cancelled. Your refund is being processed.",
      cancelled: "This ticket was cancelled and the refund is settled.",
    },
    steps: {
      booked: "Booked",
      confirmed: "Confirmed",
      journey: "Journey",
      completed: "Completed",
      cancelled: "Cancelled",
      refund: "Refund",
    },
    quota: { general: "General", tatkal: "Tatkal" },
    facts: {
      from: "From",
      to: "To",
      date: "Date",
      train: "Train",
      class: "Class",
      passengers: "Passengers",
      quota: "Quota",
      fare: "Fare",
      waitlist: "Waiting list position",
      refund: "Refund amount",
    },
  },
  hi: {
    title: "मेरे tickets",
    open: "मेरे tickets खोलें",
    close: "मेरे tickets बंद करें",
    ticket: "Ticket",
    empty: "अभी कोई ticket नहीं",
    back: "वापस",
    details: "Ticket की जानकारी",
    journeyStatus: "यात्रा की स्थिति",
    status: {
      progress: "प्रगति में",
      hold: "होल्ड पर",
      waitlist: "वेटिंग लिस्ट",
      confirmed: "कन्फ़र्म",
      completed: "यात्रा पूरी",
      refund: "Refund का इंतज़ार",
      cancelled: "रद्द",
    },
    statusNote: {
      progress:
        "Booking शुरू हो गई है। Seat reserve करने के लिए class चुनें और pay करें।",
      hold: "Bank ने payment ले लिया है पर booking अभी confirm नहीं हुई। दोबारा pay न करें।",
      waitlist:
        "आप वेटिंग लिस्ट में हैं। दूसरों के cancel करने पर seat confirm होगी।",
      confirmed: "आपकी seats confirm हैं। शुभ यात्रा।",
      completed: "यह यात्रा पूरी हो गई। हमारे साथ यात्रा करने के लिए धन्यवाद।",
      refund: "यह ticket रद्द हुआ। आपका refund process हो रहा है।",
      cancelled: "यह ticket रद्द हुआ और refund पूरा हो गया।",
    },
    steps: {
      booked: "Booked",
      confirmed: "कन्फ़र्म",
      journey: "यात्रा",
      completed: "पूरी",
      cancelled: "रद्द",
      refund: "Refund",
    },
    quota: { general: "जनरल", tatkal: "तत्काल" },
    facts: {
      from: "कहाँ से",
      to: "कहाँ तक",
      date: "तारीख",
      train: "Train",
      class: "Class",
      passengers: "यात्री",
      quota: "Quota",
      fare: "किराया",
      waitlist: "वेटिंग लिस्ट नंबर",
      refund: "Refund राशि",
    },
  },
  kn: {
    title: "ನನ್ನ tickets",
    open: "ನನ್ನ tickets ತೆರೆಯಿರಿ",
    close: "ನನ್ನ tickets ಮುಚ್ಚಿ",
    ticket: "Ticket",
    empty: "ಇನ್ನೂ ಯಾವುದೇ ticket ಇಲ್ಲ",
    back: "ಹಿಂದೆ",
    details: "Ticket ವಿವರಗಳು",
    journeyStatus: "ಪ್ರಯಾಣದ ಸ್ಥಿತಿ",
    status: {
      progress: "ಪ್ರಗತಿಯಲ್ಲಿದೆ",
      hold: "ತಡೆಹಿಡಿಯಲಾಗಿದೆ",
      waitlist: "ವೇಟಿಂಗ್ ಲಿಸ್ಟ್",
      confirmed: "ದೃಢೀಕರಿಸಲಾಗಿದೆ",
      completed: "ಪ್ರಯಾಣ ಪೂರ್ಣ",
      refund: "Refund ಗಾಗಿ ಕಾಯುತ್ತಿದೆ",
      cancelled: "ರದ್ದಾಗಿದೆ",
    },
    statusNote: {
      progress:
        "Booking ಪ್ರಾರಂಭವಾಗಿದೆ. Seat reserve ಮಾಡಲು class ಆಯ್ಕೆಮಾಡಿ ಮತ್ತು pay ಮಾಡಿ.",
      hold: "Bank payment ತೆಗೆದುಕೊಂಡಿದೆ ಆದರೆ booking ಇನ್ನೂ confirm ಆಗಿಲ್ಲ. ಮತ್ತೆ pay ಮಾಡಬೇಡಿ.",
      waitlist:
        "ನೀವು ವೇಟಿಂಗ್ ಲಿಸ್ಟ್‌ನಲ್ಲಿದ್ದೀರಿ. ಇತರರು cancel ಮಾಡಿದಂತೆ seat confirm ಆಗುತ್ತದೆ.",
      confirmed: "ನಿಮ್ಮ seats confirm ಆಗಿವೆ. ಶುಭ ಪ್ರಯಾಣ.",
      completed: "ಈ ಪ್ರಯಾಣ ಪೂರ್ಣಗೊಂಡಿದೆ. ನಮ್ಮೊಂದಿಗೆ ಪ್ರಯಾಣಿಸಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದ.",
      refund: "ಈ ticket ರದ್ದಾಗಿದೆ. ನಿಮ್ಮ refund process ಆಗುತ್ತಿದೆ.",
      cancelled: "ಈ ticket ರದ್ದಾಗಿದೆ ಮತ್ತು refund ಪೂರ್ಣಗೊಂಡಿದೆ.",
    },
    steps: {
      booked: "Booked",
      confirmed: "ದೃಢೀಕರಣ",
      journey: "ಪ್ರಯಾಣ",
      completed: "ಪೂರ್ಣ",
      cancelled: "ರದ್ದು",
      refund: "Refund",
    },
    quota: { general: "ಜನರಲ್", tatkal: "ತತ್ಕಾಲ್" },
    facts: {
      from: "ಎಲ್ಲಿಂದ",
      to: "ಎಲ್ಲಿಗೆ",
      date: "ದಿನಾಂಕ",
      train: "Train",
      class: "Class",
      passengers: "ಪ್ರಯಾಣಿಕರು",
      quota: "Quota",
      fare: "ದರ",
      waitlist: "ವೇಟಿಂಗ್ ಲಿಸ್ಟ್ ಸಂಖ್ಯೆ",
      refund: "Refund ಮೊತ್ತ",
    },
  },
};

// Same demo PNR the journey hub shows; the app does not generate PNRs yet.
const liveTicketNumber = "2845167302";

function TicketStatusTag({
  copy,
  status,
}: {
  copy: TicketCopy;
  status: TicketStatus;
}) {
  return (
    <span className={styles.ticketStatus} data-status={status}>
      {copy.status[status]}
    </span>
  );
}

function TicketTracker({
  language,
  tickets,
  onOpen,
}: {
  language: Language;
  tickets: TicketSummary[];
  onOpen: (number: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const copy = ticketCopy[language];
  const onHold = tickets.some((ticket) => ticket.status === "hold");

  return (
    <div className={styles.progressTracker}>
      {open && (
        <section
          aria-label={copy.title}
          className={styles.progressCard}
          id="ticket-card"
        >
          <div className={styles.progressCardHead}>
            <strong>{copy.title}</strong>
            <span>{tickets.length}</span>
            <button
              aria-label={copy.close}
              className={styles.progressClose}
              onClick={() => setOpen(false)}
              type="button"
            >
              <CloseIcon />
            </button>
          </div>
          {tickets.length === 0 ? (
            <p className={styles.ticketEmpty}>{copy.empty}</p>
          ) : (
            <ul className={styles.ticketList}>
              {tickets.map((ticket) => (
                <li className={styles.ticketItem} key={ticket.number}>
                  <button
                    className={styles.ticketLink}
                    onClick={() => {
                      onOpen(ticket.number);
                      setOpen(false);
                    }}
                    type="button"
                  >
                    {copy.ticket} {ticket.number}
                  </button>
                  <TicketStatusTag copy={copy} status={ticket.status} />
                  <small>
                    {ticket.from} → {ticket.to}
                  </small>
                  <small>{ticket.date}</small>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      <button
        aria-controls="ticket-card"
        aria-expanded={open}
        aria-label={`${open ? copy.close : copy.open} (${tickets.length})`}
        className={styles.progressFab}
        onClick={() => setOpen(!open)}
        type="button"
      >
        <TrainMascot />
        <span className={styles.progressBadge} data-attention={onHold}>
          {tickets.length}
        </span>
      </button>
    </div>
  );
}

function TicketDetails({
  language,
  ticket,
  onBack,
}: {
  language: Language;
  ticket: TicketSummary;
  onBack: () => void;
}) {
  const copy = ticketCopy[language];
  const facts: Array<[string, string]> = [
    [copy.facts.from, ticket.from],
    [copy.facts.to, ticket.to],
    [copy.facts.date, ticket.date],
    [copy.facts.train, `${ticket.train} (${ticket.trainNumber})`],
    [copy.facts.class, ticket.classCode],
    [copy.facts.passengers, String(ticket.passengers)],
    [copy.facts.quota, copy.quota[ticket.quota]],
    [copy.facts.fare, `Rs ${ticket.fare.toLocaleString("en-IN")}`],
  ];

  if (ticket.waitlistPosition !== undefined) {
    facts.push([copy.facts.waitlist, `WL ${ticket.waitlistPosition}`]);
  }

  if (ticket.refundAmount !== undefined) {
    facts.push([
      copy.facts.refund,
      `Rs ${ticket.refundAmount.toLocaleString("en-IN")}`,
    ]);
  }

  return (
    <section className={styles.screen} aria-labelledby="ticket-title">
      <div className={styles.ticketPageHead}>
        <button className={styles.secondary} onClick={onBack} type="button">
          ← {copy.back}
        </button>
        <p className={styles.eyebrow}>{copy.details}</p>
        <h1 id="ticket-title">
          {copy.ticket} {ticket.number}
        </h1>
        <div className={styles.ticketTags}>
          <TicketStatusTag copy={copy} status={ticket.status} />
          {ticket.quota === "tatkal" && (
            <span className={styles.ticketQuota}>{copy.quota.tatkal}</span>
          )}
        </div>
        <p>
          {ticket.from} → {ticket.to} · {ticket.date}
        </p>
      </div>

      <div className={styles.panel}>
        <h2>{copy.journeyStatus}</h2>
        <ol className={styles.ticketSteps}>
          {journeySteps(ticket.status).map((step) => (
            <li
              data-attention={
                step.state === "active" && ticket.status === "hold"
              }
              data-state={step.state}
              key={step.id}
            >
              <span aria-hidden="true">{step.state === "done" ? "✓" : ""}</span>
              {copy.steps[step.id]}
            </li>
          ))}
        </ol>
        <p className={styles.ticketNote} data-status={ticket.status}>
          {copy.statusNote[ticket.status]}
        </p>
      </div>

      <div className={styles.panel}>
        <h2>{copy.details}</h2>
        <div className={styles.checkoutFacts}>
          {facts.map(([label, value]) => (
            <Fact key={label} label={label} value={value} />
          ))}
        </div>
      </div>
    </section>
  );
}

function TrainMascot() {
  return (
    <svg
      aria-hidden="true"
      className={styles.progressMascot}
      viewBox="0 0 32 32"
    >
      <rect x="6" y="4" width="20" height="20" rx="6" fill="var(--brand)" />
      <rect x="9" y="7" width="14" height="7" rx="2" fill="#ffffff" />
      <circle cx="13" cy="10.5" r="1.4" fill="var(--ink)" />
      <circle cx="19" cy="10.5" r="1.4" fill="var(--ink)" />
      <path
        d="M11 17 q5 5 10 0"
        fill="none"
        stroke="#ffffff"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
      <circle cx="10" cy="17" r="1.1" fill="var(--rail-red)" />
      <circle cx="22" cy="17" r="1.1" fill="var(--rail-red)" />
      <path
        d="M9 24 l-3 4 M23 24 l3 4"
        stroke="var(--brand-dark)"
        strokeLinecap="round"
        strokeWidth="2"
      />
    </svg>
  );
}

function MobileBottomNav({
  language,
  view,
  onNavigate,
}: {
  language: Language;
  view: View;
  onNavigate: (view: View) => void;
}) {
  const copy = experienceCopy[language].mobile;
  const items: Array<{ id: View; label: string }> = [
    { id: "plan", label: copy.search },
    { id: "compare", label: copy.book },
    { id: "hub", label: copy.trip },
    { id: "resolution", label: copy.help },
  ];

  function isActive(target: View) {
    if (target === "compare") {
      return view === "compare" || view === "booking";
    }

    return view === target;
  }

  return (
    <nav className={styles.mobileBottomNav} aria-label="Journey navigation">
      {items.map((item) => (
        <button
          aria-current={isActive(item.id) ? "page" : undefined}
          className={`${styles.mobileBottomNavButton} ${
            isActive(item.id) ? styles.mobileBottomNavButtonActive : ""
          }`}
          key={item.id}
          onClick={() => onNavigate(item.id)}
          type="button"
        >
          <span className={styles.mobileBottomNavIcon}>
            <MobileNavIcon view={item.id} />
          </span>
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}

function MobileNavIcon({ view }: { view: View }) {
  if (view === "plan") {
    return (
      <svg
        aria-hidden="true"
        className={styles.mobileBottomNavSvg}
        focusable="false"
        viewBox="0 0 24 24"
      >
        <path
          d="M10.8 17.2a6.4 6.4 0 1 1 4.5-1.9l3.7 3.7"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="2"
        />
      </svg>
    );
  }

  if (view === "compare") {
    return (
      <svg
        aria-hidden="true"
        className={styles.mobileBottomNavSvg}
        focusable="false"
        viewBox="0 0 24 24"
      >
        <path
          d="M5 7.5h14M7 4.5h10a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2Zm2 9h6"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="2"
        />
      </svg>
    );
  }

  if (view === "hub") {
    return (
      <svg
        aria-hidden="true"
        className={styles.mobileBottomNavSvg}
        focusable="false"
        viewBox="0 0 24 24"
      >
        <path
          d="M6 17h12M8 17v2m8-2v2M7 5h10a2 2 0 0 1 2 2v7.5a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 14.5V7a2 2 0 0 1 2-2Zm1.5 4h7M8.5 13h.1m6.8 0h.1"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="2"
        />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      className={styles.mobileBottomNavSvg}
      focusable="false"
      viewBox="0 0 24 24"
    >
      <path
        d="M12 18h.01M9.8 9.5a2.4 2.4 0 1 1 3.9 1.9c-.9.7-1.7 1.3-1.7 2.6M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2"
      />
    </svg>
  );
}

function RouteMapIcon() {
  return (
    <svg
      aria-hidden="true"
      className={styles.mapIcon}
      focusable="false"
      viewBox="0 0 24 24"
    >
      <path
        d="m4 7 5-2 6 2 5-2v12l-5 2-6-2-5 2V7Zm5-2v12m6-10v12"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.9"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      aria-hidden="true"
      className={styles.closeIcon}
      focusable="false"
      viewBox="0 0 20 20"
    >
      <path
        d="m5 5 10 10M15 5 5 15"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2"
      />
    </svg>
  );
}

function PlanScreen({
  date,
  from,
  language,
  need,
  preferences,
  setDate,
  setFrom,
  setNeed,
  setTo,
  to,
  onFind,
  onGuide,
  onHelp,
}: {
  date: string;
  from: string;
  language: Language;
  need: string;
  preferences: ReturnType<typeof parseTravelNeed>;
  setDate: (value: string) => void;
  setFrom: (value: string) => void;
  setNeed: (value: string) => void;
  setTo: (value: string) => void;
  to: string;
  onFind: () => void;
  onGuide: () => void;
  onHelp: (topic: HelpTopic) => void;
}) {
  const t = content[language];
  const copy = experienceCopy[language];
  const termsHelp = helpContent[language].terms;

  return (
    <section className={styles.screen} aria-labelledby="plan-title">
      <div className={styles.planGrid}>
        <div className={styles.planner}>
          <div className={styles.plannerIntro}>
            <p className={styles.eyebrow}>{t.plan.eyebrow}</p>
            <h1 className={styles.pageTitle} id="plan-title">
              {t.plan.title}
            </h1>
            <p className={styles.lead}>{t.plan.body}</p>
          </div>

          <div className={styles.tripComposer}>
            <div className={styles.searchPanel}>
              <label className={styles.fieldLabel}>
                {t.plan.from}
                <input
                  className={styles.input}
                  value={from}
                  onChange={(event) => setFrom(event.target.value)}
                />
              </label>
              <label className={styles.fieldLabel}>
                {t.plan.to}
                <input
                  className={styles.input}
                  value={to}
                  onChange={(event) => setTo(event.target.value)}
                />
              </label>
              <label className={styles.fieldLabel}>
                {t.plan.date}
                <input
                  className={styles.input}
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                />
              </label>
            </div>

            <div className={styles.needPanel}>
              <label className={styles.queryLabel}>
                {t.plan.intentLabel}
                <textarea
                  className={styles.intentBox}
                  value={need}
                  onChange={(event) => setNeed(event.target.value)}
                />
              </label>

              <div className={styles.preferenceSummary} aria-live="polite">
                <span>{copy.common.detectedNeed}</span>
                <strong>
                  {preferences
                    .map((preference) => preference.label)
                    .join(" · ")}
                </strong>
              </div>
            </div>

            <div className={styles.plannerActions}>
              <button className={styles.primary} onClick={onFind}>
                {t.actions.search}
              </button>
              <button className={styles.secondary} onClick={onGuide}>
                {t.actions.changeGuide}
              </button>
            </div>
          </div>
        </div>

        <div className={styles.heroImagePanel}>
          <img
            alt="Long-distance train at a clean evening platform"
            src="/railway-journey.png"
          />
          <div className={styles.tripSlip}>
            <span>{t.plan.imageLabel}</span>
            <strong>New Delhi to Varanasi</strong>
            <span>
              Tomorrow, 18:45 - {t.plan.pnrLater}
              <HelpButton language={language} onOpen={onHelp} topic="pnr" />
            </span>
          </div>
        </div>
      </div>

      <div className={styles.journeyExplainer}>
        <div>
          <span className={styles.panelLabel}>{t.plan.journeyMapTitle}</span>
          <div className={styles.journeySteps} aria-label="Journey lifecycle">
            {t.lifecycle.map((item, index) => (
              <span className={styles.journeyStep} key={item}>
                <span className={styles.journeyStepIndex}>{index + 1}</span>
                {item}
              </span>
            ))}
          </div>
        </div>

        <div className={styles.quickHelpPanel}>
          <button
            className={styles.termGuideButton}
            onClick={() => onHelp("terms")}
            type="button"
          >
            <span className={styles.termGuideIcon}>?</span>
            <span className={styles.termGuideCopy}>
              <strong>{t.plan.termsTitle}</strong>
              <span>{termsHelp.body}</span>
            </span>
            <span className={styles.termGuideArrow}>›</span>
          </button>
        </div>
      </div>
    </section>
  );
}

function CompareScreen({
  date,
  from,
  language,
  preferences,
  rankedTrains,
  setDate,
  to,
  onBook,
  onHelp,
}: {
  date: string;
  from: string;
  language: Language;
  preferences: ReturnType<typeof parseTravelNeed>;
  rankedTrains: RankedTrain[];
  setDate: (value: string) => void;
  to: string;
  onBook: (train: RankedTrain, classCode: ClassAvailability["code"]) => void;
  onHelp: (topic: HelpTopic) => void;
}) {
  const t = content[language];
  const copy = experienceCopy[language];
  const [railCenter, setRailCenter] = useState(date);
  const dateOptions = buildDateOptions(railCenter, date);
  const fromCode = getStationCode(from);
  const toCode = getStationCode(to);

  return (
    <section className={styles.screen} aria-labelledby="compare-title">
      <div className={styles.resultsHero}>
        <div className={styles.routeCapsule} aria-label="Selected route">
          <strong>
            {fromCode} - {toCode}
          </strong>
          <span>{date} · General</span>
        </div>
        <div className={styles.resultsHeroText}>
          <p className={styles.eyebrow}>{t.compare.eyebrow}</p>
          <h1 id="compare-title">{t.compare.title}</h1>
          <p>{rankedTrains.length} trains available · Sorted by best fit</p>
        </div>
      </div>

      {dateOptions.length > 0 && (
        <div className={styles.dateRail} aria-label="Change journey date">
          <button
            aria-label="Earlier dates"
            className={styles.dateArrow}
            onClick={() => setRailCenter(shiftDisplayDate(railCenter, -1))}
            type="button"
          >
            ‹
          </button>
          {dateOptions.map((option) => (
            <button
              aria-pressed={option.isSelected}
              className={`${styles.dateChip} ${
                option.isSelected ? styles.dateChipActive : ""
              }`}
              key={option.value}
              onClick={() => setDate(option.value)}
              type="button"
            >
              <span>{option.month}</span>
              <strong>{option.day}</strong>
              <small>{option.weekday}</small>
            </button>
          ))}
          <button
            aria-label="Later dates"
            className={styles.dateArrow}
            onClick={() => setRailCenter(shiftDisplayDate(railCenter, 1))}
            type="button"
          >
            ›
          </button>
        </div>
      )}

      <div className={styles.summaryRibbon} aria-label="Search summary">
        <div>
          <span>{copy.common.route}</span>
          <strong>
            {from} to {to}
          </strong>
        </div>
        <div>
          <span>{copy.common.passengers}</span>
          <strong>{copy.common.saved}</strong>
        </div>
        <div>
          <span>{copy.common.next}</span>
          <strong>{copy.compare.classCta}</strong>
        </div>
      </div>

      <div className={styles.resultsLayout} data-testid="results-layout">
        <aside className={styles.decisionPanel}>
          <div>
            <span className={styles.panelLabel}>{t.compare.bestMatch}</span>
            <h2>{rankedTrains[0].name}</h2>
          </div>
          <p>{t.compare.ranked}</p>
          <div className={styles.decisionStats}>
            <div className={styles.metricRow}>
              <span>{t.compare.needMatched}</span>
              <strong>
                {preferences.map((item) => item.label).join(", ")}
              </strong>
            </div>
            <div className={styles.metricRow}>
              <span>{t.compare.availabilityShown}</span>
              <strong>{t.compare.acrossClasses}</strong>
            </div>
            <div className={styles.metricRow}>
              <span>{copy.common.next}</span>
              <strong>{copy.compare.classCta}</strong>
            </div>
          </div>
        </aside>

        <div className={styles.trainList}>
          {rankedTrains.map((train, index) => (
            <TrainCard
              index={index}
              key={train.id}
              language={language}
              train={train}
              onBook={onBook}
              onHelp={onHelp}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function TrainCard({
  index,
  language,
  train,
  onBook,
  onHelp,
}: {
  index: number;
  language: Language;
  train: RankedTrain;
  onBook: (train: RankedTrain, classCode: ClassAvailability["code"]) => void;
  onHelp: (topic: HelpTopic) => void;
}) {
  const t = content[language];
  const copy = experienceCopy[language];
  const lowestFareClass = train.classes.reduce((lowest, item) =>
    item.fare < lowest.fare ? item : lowest,
  );
  const bestFare = lowestFareClass.fare;
  const fromCode = getStationCode(train.fromStation);
  const toCode = getStationCode(train.toStation);
  const suggestedClass = train.classes.find((item) =>
    item.status.startsWith("Available"),
  );
  const availabilityPreview =
    index === 0
      ? [
          { date: "22 Aug", status: "WL 5", tone: "risk", value: "82%" },
          { date: "23 Aug", status: "WL 2", tone: "risk", value: "88%" },
          { date: "24 Aug", status: "3 seats", tone: "good", value: "3A" },
        ]
      : [
          { date: "22 Aug", status: "Available", tone: "good", value: "3A" },
          { date: "23 Aug", status: "RAC", tone: "caution", value: "SL" },
          { date: "24 Aug", status: "WL 3", tone: "risk", value: "2A" },
        ];

  return (
    <article
      className={`${styles.trainCard} ${
        index === 0 ? styles.trainCardRecommended : ""
      }`}
    >
      <div className={styles.trainCardHeader}>
        <div className={styles.trainIdentity}>
          <span
            className={`${styles.trainNumberBadge} ${
              index > 0 ? styles.trainNumberBadgeMuted : ""
            }`}
          >
            {train.number}
          </span>
          <div>
            <h2>{train.name}</h2>
            <span>
              {train.days} · {train.reliability}% on-time
            </span>
          </div>
        </div>
        <div className={styles.trainHeaderActions}>
          <span className={styles.rankLabel}>
            {index === 0
              ? t.compare.recommended
              : `${t.compare.option} ${index + 1}`}
          </span>
          <button
            aria-label={`View ${train.name} route`}
            className={styles.mapButton}
            type="button"
          >
            <RouteMapIcon />
            <span>Route</span>
          </button>
        </div>
      </div>

      <div className={styles.routeLine}>
        <div className={styles.timePoint}>
          <span>
            {copy.compare.departs} · {fromCode}
          </span>
          <strong>{train.depart}</strong>
          <small>{train.fromStation}</small>
        </div>
        <div className={styles.track}>
          <span>{train.duration}</span>
        </div>
        <div className={styles.timePoint}>
          <span>
            {copy.compare.arrives} · {toCode}
          </span>
          <strong>{train.arrive}</strong>
          <small>{train.toStation}</small>
        </div>
      </div>

      <div className={styles.trainMetaLine}>
        <span className={styles.trainSignal}>
          <strong>{suggestedClass?.code ?? train.classes[0].code}</strong>
          {suggestedClass?.status ?? train.classes[0].status}
        </span>
        <span className={styles.trainStatusPill}>
          {index === 0 ? "Fastest fit" : "Seats likely"}
        </span>
        <span className={styles.startFare}>
          Lowest {lowestFareClass.code} Rs {bestFare}
        </span>
      </div>

      <div className={styles.availabilityPreview}>
        <span className={styles.previewLabel}>Nearby dates if flexible</span>
        <div className={styles.availabilityGrid}>
          {availabilityPreview.map((item) => (
            <span
              className={`${styles.availabilityTile} ${
                item.tone === "good"
                  ? styles.availabilityTileGood
                  : item.tone === "caution"
                    ? styles.availabilityTileCaution
                    : styles.availabilityTileRisk
              }`}
              key={`${train.id}-${item.date}-${item.status}`}
            >
              <small>{item.date}</small>
              <strong>{item.status}</strong>
              <span>{item.value}</span>
            </span>
          ))}
        </div>
      </div>

      <div className={styles.classGridHeader}>
        <span>Choose class</span>
        <span>Tap a fare to continue</span>
      </div>
      <div className={styles.classGrid}>
        {train.classes.map((item) => (
          <button
            aria-label={`${item.code} ${item.status} ${item.label} Rs ${item.fare.toLocaleString(
              "en-IN",
            )}`}
            className={`${styles.classButton} ${getAvailabilityTone(
              item.status,
            )} ${
              index === 0 && item.code === suggestedClass?.code
                ? styles.classButtonPreferred
                : ""
            }`}
            key={item.code}
            onClick={() => onBook(train, item.code)}
            type="button"
          >
            <span className={styles.classCode}>{item.code}</span>
            <span className={styles.classLabel}>{item.label}</span>
            <strong>{item.status}</strong>
            <span className={styles.classFare}>
              Rs {item.fare.toLocaleString("en-IN")}
            </span>
          </button>
        ))}
      </div>

      <div className={styles.trainPromise}>
        <span>{copy.compare.pnrPromise}</span>
        <button
          className={styles.inlineHelpLink}
          onClick={() => onHelp("chart")}
          type="button"
        >
          {t.compare.classHelp}
        </button>
      </div>
    </article>
  );
}

function BookingScreen({
  fare,
  language,
  paymentState,
  selectedClass,
  selectedTrain,
  onConfirm,
  onHelp,
  onReconcile,
  onTimeout,
}: {
  fare: ReturnType<typeof totalFare>;
  language: Language;
  paymentState: PaymentState;
  selectedClass: ClassAvailability;
  selectedTrain: RankedTrain;
  onConfirm: () => void;
  onHelp: (topic: HelpTopic) => void;
  onReconcile: () => void;
  onTimeout: () => void;
}) {
  const t = content[language];
  const copy = experienceCopy[language];

  return (
    <section className={styles.screen} aria-labelledby="booking-title">
      <HeaderBlock
        body={t.booking.body}
        eyebrow={t.booking.eyebrow}
        title={t.booking.title}
      />

      <div className={styles.bookingHero}>
        <img alt="" src={selectedTrain.image} />
        <div>
          <span className={styles.panelLabel}>{copy.booking.selected}</span>
          <h2>{selectedTrain.name}</h2>
          <p>
            {selectedTrain.depart} {selectedTrain.fromStation} ·{" "}
            {selectedTrain.arrive} {selectedTrain.toStation} ·{" "}
            {selectedTrain.duration}
          </p>
          <div className={styles.bookingBadges}>
            <span>
              {selectedClass.code} · {selectedClass.status}
            </span>
            <span>{copy.common.saved}</span>
            <span>{copy.booking.pnrAfter}</span>
          </div>
        </div>
      </div>

      <div className={styles.bookingLayout}>
        <div className={styles.panel}>
          <div className={styles.sectionTitleRow}>
            <h2 id="booking-title">{t.booking.passengers}</h2>
            <HelpButton language={language} onOpen={onHelp} topic="berth" />
          </div>
          <div className={styles.passengerList}>
            {savedPassengers.map((passenger) => (
              <div className={styles.passengerRow} key={passenger.id}>
                <div>
                  <strong>{passenger.name}</strong>
                  <span>
                    Age {passenger.age} - {passenger.detail}
                  </span>
                </div>
                <span className={styles.statusTag}>{t.booking.saved}</span>
              </div>
            ))}
          </div>
          <div className={styles.checkoutFacts}>
            <Fact label="Berth request" value="Lower berth for seniors" />
            <Fact label="Contact" value={copy.booking.contactReady} />
          </div>
          <div className={styles.notice}>
            <span>{t.booking.notice}</span>
          </div>
        </div>

        <div className={`${styles.panel} ${styles.reservePanel}`}>
          <div className={styles.sectionTitleRow}>
            <h2>{t.booking.fareReview}</h2>
            <HelpButton language={language} onOpen={onHelp} topic="payment" />
          </div>
          <div className={styles.ticketSummary}>
            <strong>{selectedTrain.name}</strong>
            <span>
              {selectedClass.code} - {selectedClass.label} -{" "}
              {selectedClass.status}
              <HelpButton
                language={language}
                onOpen={onHelp}
                topic={getStatusTopic(selectedClass.status)}
              />
            </span>
          </div>
          <FareLine label={t.booking.ticketFare} value={fare.ticketFare} />
          <FareLine
            label={t.booking.reservation}
            value={fare.reservationCharge}
          />
          <FareLine label={t.booking.platform} value={fare.platformFee} />
          <div className={styles.totalLine}>
            <span>{t.booking.total}</span>
            <strong>Rs {fare.total.toLocaleString("en-IN")}</strong>
          </div>

          <div className={styles.paymentChoice}>
            <span className={styles.panelLabel}>
              {copy.booking.paymentTitle}
            </span>
            <div className={styles.paymentChoiceGrid}>
              <button
                aria-pressed="true"
                className={`${styles.paymentMethod} ${styles.paymentMethodActive}`}
                type="button"
              >
                <strong>{copy.booking.upi}</strong>
                <span>{copy.booking.upiBody}</span>
              </button>
              <button className={styles.paymentMethod} type="button">
                <strong>{copy.booking.card}</strong>
                <span>{copy.booking.cardBody}</span>
              </button>
              <button className={styles.paymentMethod} type="button">
                <strong>{copy.booking.netbanking}</strong>
                <span>{copy.booking.netbankingBody}</span>
              </button>
            </div>
          </div>

          {paymentState === "BOOKING_PENDING" && (
            <div className={styles.paymentAlert} role="status">
              <strong>
                {t.booking.paymentAlertTitle}
                <HelpButton
                  language={language}
                  onOpen={onHelp}
                  topic="payment"
                />
              </strong>
              <span>{t.booking.paymentAlertBody}</span>
              <button className={styles.secondary} onClick={onReconcile}>
                {t.actions.reconcile}
              </button>
            </div>
          )}

          <div className={styles.checkoutAssurance}>
            {copy.booking.reassurance.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>

          <div className={styles.buttonRow}>
            <button className={styles.primary} onClick={onConfirm}>
              {t.actions.pay}
            </button>
            <button className={styles.secondary} onClick={onTimeout}>
              {t.actions.timeout}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function JourneyHub({
  delayMinutes,
  impact,
  language,
  selectedClass,
  selectedTrain,
  onDelay,
  onHelp,
  onResolution,
}: {
  delayMinutes: number;
  impact: ReturnType<typeof disruptionImpact>;
  language: Language;
  selectedClass: ClassAvailability;
  selectedTrain: RankedTrain;
  onDelay: () => void;
  onHelp: (topic: HelpTopic) => void;
  onResolution: () => void;
}) {
  const t = content[language];
  const copy = experienceCopy[language];
  const disruptionBody = t.hub.disruptionBody
    .replace("{arrival}", impact.newArrival)
    .replace("{connection}", impact.connectionTime);
  const fromCode = getStationCode(selectedTrain.fromStation);
  const toCode = getStationCode(selectedTrain.toStation);

  return (
    <section className={styles.screen} aria-labelledby="hub-title">
      <HeaderBlock
        body={t.hub.body}
        eyebrow={t.hub.eyebrow}
        title={t.hub.title}
      />

      <div className={styles.liveUpdateCard}>
        <div>
          <span className={styles.panelLabel}>Upcoming journey</span>
          <h2>
            {fromCode} to {toCode}
          </h2>
          <p>
            {selectedTrain.number} · {selectedTrain.name} · {selectedClass.code}
          </p>
        </div>
        <div className={styles.platformBadge}>
          <span>{delayMinutes > 0 ? "Running late" : "On time"}</span>
          <strong>{delayMinutes > 0 ? impact.newArrival : "PF TBA"}</strong>
        </div>
      </div>

      <div className={styles.hubGrid}>
        <div className={styles.ticketPanel}>
          <span className={styles.panelLabel}>{t.hub.confirmed}</span>
          <h2 id="hub-title">
            PNR 2845167302
            <HelpButton language={language} onOpen={onHelp} topic="pnr" />
          </h2>
          <div className={styles.ticketRouteSummary}>
            <span className={styles.trainNumberBadge}>
              {selectedTrain.number}
            </span>
            <div>
              <strong>
                {fromCode} → {toCode}
              </strong>
              <span>
                {selectedTrain.depart} to {selectedTrain.arrive} ·{" "}
                {selectedTrain.duration}
              </span>
            </div>
          </div>
          <div className={styles.tripStatusStrip}>
            <div>
              <span>{copy.hub.status}</span>
              <strong>{selectedClass.status}</strong>
            </div>
            <div>
              <span>{copy.hub.platform}</span>
              <strong>TBA</strong>
            </div>
          </div>
          <div className={styles.ticketMeta}>
            <div>
              <span>Train</span>
              <strong>{selectedTrain.name}</strong>
            </div>
            <div>
              <span>Class</span>
              <strong>{selectedClass.code}</strong>
            </div>
            <div>
              <span>Coach</span>
              <strong>B3</strong>
            </div>
            <div>
              <span>
                Berths
                <HelpButton language={language} onOpen={onHelp} topic="berth" />
              </span>
              <strong>37, 38, 41</strong>
            </div>
          </div>
          <div className={styles.ticketActionRow}>
            <button type="button">Save</button>
            <button type="button">Ticket QR</button>
            <button type="button">Share live</button>
          </div>
        </div>

        <div className={styles.panel}>
          <div className={styles.sectionTitleRow}>
            <h2>{t.hub.beforeLeave}</h2>
            <HelpButton language={language} onOpen={onHelp} topic="boarding" />
          </div>
          <div className={styles.hubInsightGrid}>
            <div>
              <strong>{copy.hub.chart}</strong>
              <span>{copy.hub.chartBody}</span>
            </div>
            <div>
              <strong>{copy.hub.share}</strong>
              <span>{copy.hub.shareBody}</span>
            </div>
            <div>
              <strong>{copy.hub.platform}</strong>
              <span>{copy.hub.platformBody}</span>
            </div>
          </div>
          <ul className={styles.cleanList}>
            {t.hub.checklist.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className={styles.panel}>
          <h2>{t.hub.liveStatus}</h2>
          <img
            alt=""
            className={styles.inlineImage}
            src={delayMinutes > 0 ? "/disruption.png" : selectedTrain.image}
          />
          <div className={styles.statusBoard}>
            <span>{delayMinutes > 0 ? t.hub.late : t.hub.onTime}</span>
            <strong>
              {delayMinutes > 0
                ? `${Math.floor(delayMinutes / 60)}h ${delayMinutes % 60}m late`
                : t.hub.noDelay}
            </strong>
          </div>
          <button className={styles.secondary} onClick={onDelay}>
            {t.actions.simulateDelay}
          </button>
        </div>
      </div>

      {delayMinutes > 0 && (
        <div className={styles.disruptionPanel} role="status">
          <div>
            <span className={styles.panelLabel}>Disruption detected</span>
            <h2>{t.hub.disruptionTitle}</h2>
            <p>{disruptionBody}</p>
          </div>
          <div className={styles.optionGrid}>
            <button className={styles.optionButton}>
              {t.actions.continue}
            </button>
            <button className={styles.optionButton}>
              {t.actions.findAlternatives}
            </button>
            <button className={styles.primary} onClick={onResolution}>
              {t.actions.refund}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function ResolutionScreen({
  claimSubmitted,
  impact,
  language,
  selectedTrain,
  timeline,
  onHelp,
  onOps,
  onSubmitClaim,
}: {
  claimSubmitted: boolean;
  impact: ReturnType<typeof disruptionImpact>;
  language: Language;
  selectedTrain: RankedTrain;
  timeline: ReturnType<typeof refundTimeline>;
  onHelp: (topic: HelpTopic) => void;
  onOps: () => void;
  onSubmitClaim: () => void;
}) {
  const t = content[language];
  const copy = experienceCopy[language];

  return (
    <section className={styles.screen} aria-labelledby="resolution-title">
      <HeaderBlock
        body={t.resolution.body}
        eyebrow={t.resolution.eyebrow}
        title={claimSubmitted ? t.resolution.caseTitle : t.resolution.title}
      />

      <div className={styles.resolutionGrid}>
        <div className={styles.panel}>
          <div className={styles.sectionTitleRow}>
            <h2 id="resolution-title">{t.resolution.current}</h2>
            <HelpButton language={language} onOpen={onHelp} topic="tdr" />
          </div>
          <div className={styles.refundPath}>
            <span className={styles.panelLabel}>
              {copy.resolution.pathTitle}
            </span>
            <div className={styles.refundPathGrid}>
              <div>
                <strong>{copy.resolution.eligibility}</strong>
                <span>{copy.resolution.eligibilityBody}</span>
              </div>
              <div>
                <strong>{copy.resolution.evidence}</strong>
                <span>{copy.resolution.evidenceBody}</span>
              </div>
              <div>
                <strong>{copy.resolution.owner}</strong>
                <span>{copy.resolution.ownerBody}</span>
              </div>
            </div>
          </div>
          <div className={styles.factGrid}>
            <Fact label="PNR" value="2845167302" />
            <Fact label="Train" value={selectedTrain.name} />
            <Fact label={t.resolution.newArrival} value={impact.newArrival} />
            <Fact
              label={t.resolution.connection}
              value={t.resolution.missedRisk}
            />
            <Fact label={t.resolution.owner} value={impact.owner} />
            <Fact
              label={t.resolution.nextAction}
              value={t.resolution.nothing}
            />
          </div>
          {!claimSubmitted ? (
            <button className={styles.primary} onClick={onSubmitClaim}>
              {t.resolution.submit}
            </button>
          ) : (
            <button className={styles.secondary} onClick={onOps}>
              {t.resolution.openOps}
            </button>
          )}
        </div>

        <Timeline events={timeline} />
      </div>
    </section>
  );
}

function OperatorScreen({
  claimSubmitted,
  delayMinutes,
  impact,
  language,
  selectedTrain,
  timeline,
}: {
  claimSubmitted: boolean;
  delayMinutes: number;
  impact: ReturnType<typeof disruptionImpact>;
  language: Language;
  selectedTrain: RankedTrain;
  timeline: ReturnType<typeof refundTimeline>;
}) {
  const t = content[language];

  return (
    <section className={styles.screen} aria-labelledby="ops-title">
      <HeaderBlock
        body={t.ops.body}
        eyebrow={t.ops.eyebrow}
        title={t.ops.title}
      />

      <div className={styles.opsGrid}>
        <div className={styles.panel}>
          <h2 id="ops-title">{t.ops.queue}</h2>
          <div className={styles.queueItem}>
            <strong>{claimSubmitted ? "RF-2048" : t.ops.noClaim}</strong>
            <span>PNR 2845167302 - {selectedTrain.name}</span>
            <span>
              Delay event:{" "}
              {delayMinutes > 0 ? `${delayMinutes} minutes` : "none"}
            </span>
            <span>Owner: {claimSubmitted ? impact.owner : "Passenger"}</span>
          </div>
        </div>
        <div className={styles.panel}>
          <h2>{t.ops.chain}</h2>
          <div className={styles.serviceChain}>
            {serviceChain.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
        </div>
        <Timeline events={timeline} />
      </div>
    </section>
  );
}

function HeaderBlock({
  body,
  eyebrow,
  title,
}: {
  body: string;
  eyebrow: string;
  title: string;
}) {
  return (
    <header className={styles.headerBlock}>
      <p className={styles.eyebrow}>{eyebrow}</p>
      <h1>{title}</h1>
      <p>{body}</p>
    </header>
  );
}

function HelpButton({
  language,
  onOpen,
  topic,
}: {
  language: Language;
  onOpen: (topic: HelpTopic) => void;
  topic: HelpTopic;
}) {
  const help = helpContent[language][topic];

  return (
    <span className={styles.helpWrap}>
      <button
        aria-label={`${help.title}: ${help.body}`}
        className={styles.helpButton}
        onClick={(event) => {
          event.stopPropagation();
          onOpen(topic);
        }}
        type="button"
      >
        ?
      </button>
      <span className={styles.helpTooltip} role="tooltip">
        <strong>{help.title}</strong>
        <span>{help.body}</span>
      </span>
    </span>
  );
}

function HelpSheet({
  language,
  topic,
  onClose,
}: {
  language: Language;
  topic: HelpTopic | null;
  onClose: () => void;
}) {
  if (!topic) {
    return null;
  }

  const t = content[language];
  const help = helpContent[language][topic];
  const railTermTopics: HelpTopic[] = ["rac", "wl", "chart", "tdr"];

  return (
    <div className={styles.helpSheetBackdrop} onClick={onClose}>
      <section
        aria-labelledby="help-sheet-title"
        aria-modal="true"
        className={styles.helpSheet}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <span className={styles.helpSheetGrabber} />
        <div className={styles.helpSheetHeader}>
          <div>
            <span>{t.help.title}</span>
            <h2 id="help-sheet-title">{help.title}</h2>
          </div>
          <button
            aria-label={t.help.close}
            className={styles.helpSheetClose}
            onClick={onClose}
            type="button"
          >
            <CloseIcon />
          </button>
        </div>
        {topic === "terms" ? (
          <div className={styles.helpTermList}>
            {railTermTopics.map((termTopic) => {
              const term = helpContent[language][termTopic];

              return (
                <div className={styles.helpTermItem} key={termTopic}>
                  <strong>{term.title}</strong>
                  <span>{term.body}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <p>{help.body}</p>
        )}
        <button className={styles.helpSheetPrimary} onClick={onClose}>
          Got it
        </button>
      </section>
    </div>
  );
}

function LoginSheet({
  isSignedIn,
  language,
  onClose,
  onSignIn,
}: {
  isSignedIn: boolean;
  language: Language;
  onClose: () => void;
  onSignIn: () => void;
}) {
  const t = content[language];

  return (
    <div className={styles.loginBackdrop} onClick={onClose}>
      <section
        aria-labelledby="login-title"
        aria-modal="true"
        className={styles.loginSheet}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className={styles.loginHero}>
          <span className={styles.logoMark}>
            <IrctcLogoMark />
          </span>
          <div>
            <p className={styles.eyebrow}>
              {isSignedIn ? t.auth.signedIn : t.actions.login}
            </p>
            <h2 id="login-title">
              {isSignedIn ? t.auth.demoUser : t.auth.title}
            </h2>
            <p>{t.auth.body}</p>
          </div>
          <button
            className={styles.closeButton}
            onClick={onClose}
            type="button"
          >
            {t.actions.close}
          </button>
        </div>

        <div className={styles.loginGrid}>
          <div className={styles.loginForm}>
            <label>
              <span>{t.auth.userId}</span>
              <input
                autoComplete="username"
                className={styles.loginInput}
                defaultValue={isSignedIn ? "demo@irctc" : ""}
                inputMode="email"
              />
            </label>
            <label>
              <span>{t.auth.password}</span>
              <input
                autoComplete="current-password"
                className={styles.loginInput}
                defaultValue={isSignedIn ? "demo-otp" : ""}
                type="password"
              />
            </label>
            <label className={styles.rememberRow}>
              <input type="checkbox" />
              <span>{t.auth.remember}</span>
            </label>
            <button className={styles.primary} onClick={onSignIn} type="button">
              {isSignedIn ? t.auth.account : t.auth.submit}
            </button>
          </div>

          <div className={styles.loginAssurance}>
            {t.auth.secure.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
        </div>

        <div className={styles.loginFooter}>
          <button className={styles.loginTextButton} type="button">
            {t.auth.create}
          </button>
          <button
            className={styles.loginTextButton}
            onClick={onClose}
            type="button"
          >
            {t.auth.guest}
          </button>
        </div>
      </section>
    </div>
  );
}

function Timeline({ events }: { events: ReturnType<typeof refundTimeline> }) {
  return (
    <div className={styles.panel}>
      <h2>Status timeline</h2>
      <div className={styles.timeline}>
        {events.map((event) => (
          <div
            className={styles.timelineItem}
            key={`${event.date}-${event.title}`}
          >
            <span className={`${styles.dot} ${styles[event.state]}`} />
            <div>
              <span className={styles.timelineDate}>{event.date}</span>
              <strong>{event.title}</strong>
              <p>{event.detail}</p>
              <span className={styles.owner}>Owner: {event.owner}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FareLine({ label, value }: { label: string; value: number }) {
  return (
    <div className={styles.fareLine}>
      <span>{label}</span>
      <strong>Rs {value.toLocaleString("en-IN")}</strong>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.fact}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
