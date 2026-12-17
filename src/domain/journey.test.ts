import { describe, expect, it } from "vitest";

import {
  disruptionImpact,
  journeySteps,
  liveTicketStatus,
  parseTravelNeed,
  rankTrains,
  refundTimeline,
  totalFare,
} from "./journey";

describe("journey orchestration helpers", () => {
  it("turns natural language into structured preferences", () => {
    const preferences = parseTravelNeed(
      "I am travelling with my parents and need to arrive before 8am.",
    );

    expect(preferences.map((preference) => preference.id)).toEqual([
      "arrive-before-8",
      "senior-friendly",
    ]);
  });

  it("ranks the overnight direct train first for the demo need", () => {
    const ranked = rankTrains(
      parseTravelNeed("Parents, direct train, arrive before 8am"),
    );

    expect(ranked[0].id).toBe("shiv-ganga");
    expect(ranked[0].reasons).toContain("Before 8am");
  });

  it("calculates a deterministic fare breakdown", () => {
    const [train] = rankTrains(parseTravelNeed("before 8am"));
    const fare = totalFare(train, "3A");

    expect(fare.ticketFare).toBe(3540);
    expect(fare.total).toBe(3755);
  });

  it("detects a missed connection from the late train event", () => {
    const impact = disruptionImpact(250);

    expect(impact.newArrival).toBe("11:15");
    expect(impact.missedConnection).toBe(true);
  });

  it("routes submitted refund work to the concerned railway", () => {
    const timeline = refundTimeline(true);

    expect(timeline[2]).toMatchObject({
      title: "Sent to Northern Railway",
      owner: "Concerned Railway",
      state: "active",
    });
  });
});

describe("liveTicketStatus", () => {
  it("follows the booking from progress to hold to completed", () => {
    expect(liveTicketStatus("IDLE")).toBe("progress");
    expect(liveTicketStatus("BANK_AUTHORISED")).toBe("progress");
    expect(liveTicketStatus("BOOKING_PENDING")).toBe("hold");
    expect(liveTicketStatus("BOOKING_CONFIRMED")).toBe("confirmed");
  });
});

describe("journeySteps", () => {
  const states = (status: Parameters<typeof journeySteps>[0]) =>
    journeySteps(status).map((step) => `${step.id}:${step.state}`);

  it("shows an upcoming confirmed trip waiting for the journey", () => {
    expect(states("confirmed")).toEqual([
      "booked:done",
      "confirmed:done",
      "journey:active",
      "completed:waiting",
    ]);
  });

  it("keeps a waitlisted ticket waiting for confirmation", () => {
    expect(states("waitlist")[1]).toBe("confirmed:active");
  });

  it("marks every travel step done once the journey is completed", () => {
    expect(states("completed").every((s) => s.endsWith(":done"))).toBe(true);
  });

  it("uses the refund path for cancelled tickets", () => {
    expect(states("refund")).toEqual([
      "booked:done",
      "cancelled:done",
      "refund:active",
    ]);
    expect(states("cancelled").every((s) => s.endsWith(":done"))).toBe(true);
  });
});
