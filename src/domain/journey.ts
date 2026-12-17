export type View =
  "plan" | "compare" | "booking" | "hub" | "resolution" | "ops" | "ticket";

export type Preference = {
  id: string;
  label: string;
  explanation: string;
};

export type ClassAvailability = {
  code: "SL" | "3A" | "2A" | "CC";
  label: string;
  status: string;
  fare: number;
};

export type TrainOption = {
  id: string;
  image: string;
  name: string;
  number: string;
  depart: string;
  arrive: string;
  duration: string;
  days: string;
  fromStation: string;
  toStation: string;
  reliability: number;
  tags: string[];
  classes: ClassAvailability[];
};

export type RankedTrain = TrainOption & {
  score: number;
  reasons: string[];
};

export type PaymentState =
  | "IDLE"
  | "PAYMENT_INITIATED"
  | "BANK_AUTHORISED"
  | "BOOKING_PENDING"
  | "BOOKING_CONFIRMED";

export type RefundEvent = {
  date: string;
  title: string;
  detail: string;
  owner:
    "Passenger" | "IRCTC OneJourney" | "Concerned Railway" | "Payment Rail";
  state: "done" | "active" | "waiting";
};

export const trainOptions: TrainOption[] = [
  {
    id: "shiv-ganga",
    image: "/train-night.png",
    name: "Shiv Ganga Express",
    number: "12560",
    depart: "18:45",
    arrive: "07:05",
    duration: "12h 20m",
    days: "Runs daily",
    fromStation: "New Delhi",
    toStation: "Varanasi Jn",
    reliability: 88,
    tags: ["arrives before 8am", "senior-friendly", "direct"],
    classes: [
      { code: "3A", label: "AC 3 Tier", status: "Available 24", fare: 1180 },
      { code: "SL", label: "Sleeper", status: "RAC 18", fare: 510 },
      { code: "2A", label: "AC 2 Tier", status: "Available 6", fare: 1720 },
    ],
  },
  {
    id: "mahamana",
    image: "/railway-journey.png",
    name: "Mahamana Express",
    number: "22418",
    depart: "18:40",
    arrive: "08:25",
    duration: "13h 45m",
    days: "Mon, Wed, Fri",
    fromStation: "New Delhi",
    toStation: "Varanasi Jn",
    reliability: 79,
    tags: ["direct", "lower fare"],
    classes: [
      { code: "SL", label: "Sleeper", status: "Available 42", fare: 455 },
      { code: "3A", label: "AC 3 Tier", status: "Available 8", fare: 1090 },
      { code: "2A", label: "AC 2 Tier", status: "WL 3", fare: 1610 },
    ],
  },
  {
    id: "vandebharat",
    image: "/train-day.png",
    name: "Vande Bharat Express",
    number: "22436",
    depart: "06:00",
    arrive: "14:00",
    duration: "8h 00m",
    days: "Tue-Sun",
    fromStation: "New Delhi",
    toStation: "Varanasi Jn",
    reliability: 91,
    tags: ["fastest", "day journey", "chair car"],
    classes: [
      { code: "CC", label: "Chair Car", status: "Available 31", fare: 1760 },
      { code: "2A", label: "Executive", status: "Available 4", fare: 3310 },
    ],
  },
];

export const savedPassengers = [
  {
    id: "anita",
    name: "Anita Sharma",
    age: 62,
    detail: "Senior, lower berth",
  },
  {
    id: "ramesh",
    name: "Ramesh Sharma",
    age: 66,
    detail: "Senior, lower berth",
  },
  {
    id: "karthik",
    name: "Karthik Sharma",
    age: 31,
    detail: "Window, primary contact",
  },
];

export function parseTravelNeed(raw: string): Preference[] {
  const text = raw.toLowerCase();
  const preferences: Preference[] = [];

  if (
    text.includes("before 8") ||
    text.includes("before 8am") ||
    text.includes("8 बजे") ||
    text.includes("८ बजे") ||
    text.includes("8ಕ್ಕೆ")
  ) {
    preferences.push({
      id: "arrive-before-8",
      label: "Arrive before 8am",
      explanation: "Prioritise trains scheduled to arrive before 08:00.",
    });
  }

  if (
    text.includes("parent") ||
    text.includes("senior") ||
    text.includes("family") ||
    text.includes("परिवार") ||
    text.includes("माता") ||
    text.includes("पिता") ||
    text.includes("सीनियर") ||
    text.includes("ಕುಟುಂಬ") ||
    text.includes("ಹಿರಿಯ") ||
    text.includes("ಅಪ್ಪ") ||
    text.includes("ಅಮ್ಮ")
  ) {
    preferences.push({
      id: "senior-friendly",
      label: "Senior-friendly",
      explanation: "Prefer direct trains and show berth caveats clearly.",
    });
  }

  if (
    text.includes("direct") ||
    text.includes("no change") ||
    text.includes("सीधी") ||
    text.includes("बदलना") ||
    text.includes("ನೇರ") ||
    text.includes("ಬದಲಾವಣೆ")
  ) {
    preferences.push({
      id: "direct",
      label: "Direct train",
      explanation: "Avoid routes that add a connection.",
    });
  }

  if (preferences.length === 0) {
    preferences.push({
      id: "balanced",
      label: "Balanced recommendation",
      explanation:
        "Rank by availability, timing, reliability, and fare clarity.",
    });
  }

  return preferences;
}

export function rankTrains(preferences: Preference[]): RankedTrain[] {
  const preferenceIds = new Set(preferences.map((preference) => preference.id));

  return trainOptions
    .map((train) => {
      const reasons: string[] = [];
      let score = train.reliability;

      if (
        preferenceIds.has("arrive-before-8") &&
        train.tags.includes("arrives before 8am")
      ) {
        score += 20;
        reasons.push("Before 8am");
      }

      if (
        preferenceIds.has("senior-friendly") &&
        train.tags.includes("senior-friendly")
      ) {
        score += 12;
        reasons.push("Parent friendly");
      }

      if (train.tags.includes("direct")) {
        score += 8;
        reasons.push("Direct");
      }

      if (train.classes.some((item) => item.status.startsWith("Available"))) {
        score += 8;
        reasons.push("Available now");
      }

      return {
        ...train,
        score,
        reasons,
      };
    })
    .sort((a, b) => b.score - a.score);
}

export function totalFare(
  train: TrainOption,
  classCode: ClassAvailability["code"],
) {
  const selected = train.classes.find((item) => item.code === classCode);
  const ticketFare = (selected?.fare ?? 0) * savedPassengers.length;
  const reservationCharge = 60 * savedPassengers.length;
  const platformFee = 35;

  return {
    ticketFare,
    reservationCharge,
    platformFee,
    total: ticketFare + reservationCharge + platformFee,
  };
}

export function disruptionImpact(delayMinutes: number) {
  const arrivalHour = 7;
  const arrivalMinute = 5 + delayMinutes;
  const hoursToAdd = Math.floor(arrivalMinute / 60);
  const minutes = arrivalMinute % 60;
  const arrival = `${String(arrivalHour + hoursToAdd).padStart(2, "0")}:${String(
    minutes,
  ).padStart(2, "0")}`;

  return {
    newArrival: arrival,
    connectionTime: "09:50",
    missedConnection: delayMinutes >= 165,
    deadline:
      "TDR must be filed within the displayed rule window after charting.",
    owner: "Concerned Railway",
  };
}

export function refundTimeline(submitted: boolean): RefundEvent[] {
  if (!submitted) {
    return [
      {
        date: "Now",
        title: "Review eligible route",
        detail: "OneJourney explains the cancellation/TDR path before filing.",
        owner: "Passenger",
        state: "active",
      },
      {
        date: "Next",
        title: "Submit structured TDR",
        detail: "Claim facts are sent to the simulated IRCTC refund workflow.",
        owner: "Passenger",
        state: "waiting",
      },
    ];
  }

  return [
    {
      date: "20 Aug",
      title: "TDR submitted",
      detail: "Reason, PNR, delay evidence and passenger choice captured.",
      owner: "IRCTC OneJourney",
      state: "done",
    },
    {
      date: "20 Aug",
      title: "Received by IRCTC",
      detail: "Claim checked for completeness before routing.",
      owner: "IRCTC OneJourney",
      state: "done",
    },
    {
      date: "21 Aug",
      title: "Sent to Northern Railway",
      detail: "Final decision sits with the concerned railway in this mock.",
      owner: "Concerned Railway",
      state: "active",
    },
    {
      date: "Expected",
      title: "Next update",
      detail: "Passenger does not need to do anything for five working days.",
      owner: "Concerned Railway",
      state: "waiting",
    },
  ];
}

export type TicketStatus =
  | "progress"
  | "hold"
  | "waitlist"
  | "confirmed"
  | "completed"
  | "refund"
  | "cancelled";

export type TicketSummary = {
  number: string;
  status: TicketStatus;
  from: string;
  to: string;
  date: string;
  train: string;
  trainNumber: string;
  classCode: string;
  passengers: number;
  fare: number;
  quota: "general" | "tatkal";
  waitlistPosition?: number;
  refundAmount?: number;
};

// shortcut: fixed demo history, replace with the user's real bookings once there is a backend.
export const sampleTickets: TicketSummary[] = [
  {
    number: "8421563097",
    status: "hold",
    from: "Bengaluru",
    to: "Mysuru",
    date: "24 Aug 2026",
    train: "Chamundi Express",
    trainNumber: "16216",
    classCode: "CC",
    passengers: 2,
    fare: 640,
    quota: "general",
  },
  {
    number: "5602194478",
    status: "confirmed",
    from: "Hyderabad",
    to: "Vijayawada",
    date: "28 Aug 2026",
    train: "Godavari Express",
    trainNumber: "12728",
    classCode: "3A",
    passengers: 1,
    fare: 1180,
    quota: "tatkal",
  },
  {
    number: "7314480021",
    status: "waitlist",
    from: "Kolkata",
    to: "Patna",
    date: "2 Sep 2026",
    train: "Howrah Patna Express",
    trainNumber: "12023",
    classCode: "2A",
    passengers: 2,
    fare: 2860,
    quota: "general",
    waitlistPosition: 12,
  },
  {
    number: "9925310468",
    status: "refund",
    from: "Jaipur",
    to: "Agra",
    date: "9 Aug 2026",
    train: "Marudhar Express",
    trainNumber: "14853",
    classCode: "SL",
    passengers: 3,
    fare: 1260,
    quota: "general",
    refundAmount: 1080,
  },
  {
    number: "4307218865",
    status: "completed",
    from: "Mumbai",
    to: "Pune",
    date: "2 Jul 2026",
    train: "Deccan Queen",
    trainNumber: "12123",
    classCode: "CC",
    passengers: 2,
    fare: 780,
    quota: "general",
  },
  {
    number: "6159034412",
    status: "cancelled",
    from: "Chennai",
    to: "Madurai",
    date: "20 Jul 2026",
    train: "Vaigai Express",
    trainNumber: "12635",
    classCode: "CC",
    passengers: 1,
    fare: 455,
    quota: "tatkal",
    refundAmount: 0,
  },
];

export function liveTicketStatus(paymentState: PaymentState): TicketStatus {
  if (paymentState === "BOOKING_CONFIRMED") {
    return "confirmed";
  }

  return paymentState === "BOOKING_PENDING" ? "hold" : "progress";
}

export type JourneyStepId =
  "booked" | "confirmed" | "journey" | "completed" | "cancelled" | "refund";

// Cancelled tickets follow a refund path instead of the travel path.
export function journeySteps(
  status: TicketStatus,
): Array<{ id: JourneyStepId; state: "done" | "active" | "waiting" }> {
  const cancelPath = status === "refund" || status === "cancelled";
  const ids: JourneyStepId[] = cancelPath
    ? ["booked", "cancelled", "refund"]
    : ["booked", "confirmed", "journey", "completed"];
  const doneCount = {
    progress: 0,
    hold: 0,
    waitlist: 1,
    confirmed: 2,
    completed: 4,
    refund: 2,
    cancelled: 3,
  }[status];

  return ids.map((id, index) => ({
    id,
    state:
      index < doneCount ? "done" : index === doneCount ? "active" : "waiting",
  }));
}
