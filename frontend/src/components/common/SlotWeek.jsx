// src/components/common/SlotWeek.jsx
// Motif décoratif des pages publiques (masqué aux lecteurs d'écran) :
// ce ne sont pas de vraies disponibilités.

const DAYS = ["lun.", "mar.", "mer.", "jeu.", "ven."];
const TIMES = ["9:00", "9:30", "10:30", "14:00", "15:30", "16:30"];
const TAKEN = new Set(["0-0", "0-2", "0-5", "1-1", "1-3", "2-0", "2-4", "3-1", "3-2", "3-5", "4-0", "4-3"]);
const CHOSEN = "2-2";

const getSlotClass = (key) => {
  if (key === CHOSEN) return "slot-chosen";
  return TAKEN.has(key) ? "slot-taken" : undefined;
};

function SlotWeek() {
  return (
    <div className="slot-week" aria-hidden="true">
      {DAYS.map((day) => (
        <span className="slot-day" key={day}>
          {day}
        </span>
      ))}
      {TIMES.map((time, row) =>
        DAYS.map((day, column) => (
          <span key={`${day}-${time}`} className={getSlotClass(`${column}-${row}`)}>
            {time}
          </span>
        )),
      )}
    </div>
  );
}

export default SlotWeek;
