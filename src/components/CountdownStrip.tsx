import React, { useEffect, useState } from 'react';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  hasStarted: boolean;
}

// Saturday, February 6, 2027 at 6:30 PM CST (UTC-6)
const EVENT_TIMESTAMP = new Date('2027-02-06T18:30:00-06:00').getTime();

function computeTimeLeft(): TimeLeft {
  const diff = EVENT_TIMESTAMP - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, hasStarted: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, hasStarted: false };
}

export const CountdownStrip: React.FC = () => {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => computeTimeLeft());

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeLeft(computeTimeLeft());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  if (timeLeft.hasStarted) {
    return (
      <div className="border-y border-[#D4AF37]/25 py-4">
        <p className="text-sm font-medium text-[#F5DF97]">
          Curtain Up · The Murder Mystery Dinner at Ida Claire is underway.
        </p>
      </div>
    );
  }

  const units = [
    { label: 'Days', value: String(timeLeft.days).padStart(2, '0') },
    { label: 'Hours', value: String(timeLeft.hours).padStart(2, '0') },
    { label: 'Minutes', value: String(timeLeft.minutes).padStart(2, '0') },
    { label: 'Seconds', value: String(timeLeft.seconds).padStart(2, '0') },
  ];

  return (
    <div className="border-y border-[#D4AF37]/20 py-5">
      <div className="mb-3">
        <span className="text-xs font-medium text-[#C8BE9F]">
          Countdown to Curtain
        </span>
      </div>
      <div className="grid grid-cols-4 gap-3 sm:gap-5">
        {units.map((unit) => (
          <div
            key={unit.label}
            className="rounded-lg border border-[#D4AF37]/20 bg-[#07241B]/70 px-3 py-2.5 text-center"
          >
            <div className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#FAF3DF] tracking-tight">
              {unit.value}
            </div>
            <div className="text-[11px] font-medium text-[#B8AE90] mt-0.5">
              {unit.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
