import { useEffect, useState } from 'react';

export function useISTClock() {
  const [state, setState] = useState({
    timeString: '',
    dateString: '',
    istDate: null,
  });

  useEffect(() => {
    const formatterTime = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });

    const formatterDate = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const tick = () => {
      const now = new Date();
      const timeString = formatterTime.format(now);
      const dateString = formatterDate.format(now);
      setState({
        timeString,
        dateString,
        istDate: now,
      });
    };

    tick(); // initialise immediately
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return state;
}

