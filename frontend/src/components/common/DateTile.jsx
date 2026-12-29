import { formatDate, getDateParts } from "../../utils/format";

function DateTile({ date, isMuted = false }) {
  const { weekday, day, month } = getDateParts(date);

  return (
    <time
      className={`date-tile${isMuted ? " muted" : ""}`}
      dateTime={date.slice(0, 10)}
      aria-label={formatDate(date)}
    >
      <span>{weekday}</span>
      <strong>{day}</strong>
      <span>{month}</span>
    </time>
  );
}

export default DateTile;
