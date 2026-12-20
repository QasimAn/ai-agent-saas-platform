import {
  fromZonedTime,
  toZonedTime,
} from "date-fns-tz";

export function calculateNextDailyRun({
  time,
  timezone,
  after = new Date(),
}: {
  time: string;
  timezone: string;
  after?: Date;
}) {
  if (!time || typeof time !== "string" || !time.includes(":")) {
    throw new Error("Schedule time is missing or invalid: " + time);
  }

  if (!timezone || typeof timezone !== "string") {
    throw new Error("Timezone is missing or invalid: " + timezone);
  }

  const [hour, minute] = time
    .split(":")
    .map(Number);

  const localAfter = toZonedTime(
    after,
    timezone,
  );

  const localCandidate = new Date(localAfter);

  localCandidate.setHours(
    hour,
    minute,
    0,
    0,
  );

  let candidateUtc = fromZonedTime(
    localCandidate,
    timezone,
  );

  // Today's scheduled time has passed.
  if (candidateUtc <= after) {
    localCandidate.setDate(
      localCandidate.getDate() + 1,
    );

    candidateUtc = fromZonedTime(
      localCandidate,
      timezone,
    );
  }

  return candidateUtc;
}