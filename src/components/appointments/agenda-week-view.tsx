import {
  CalendarAppointmentBlock,
  CalendarHourLines,
  CalendarLegend,
  CalendarTimeGutter,
  CalendarTimeOffBlock,
} from "@/components/appointments/calendar-parts";
import { Card, CardContent } from "@/components/ui/card";
import {
  CALENDAR_HEIGHT,
  getTimePosition,
  layoutAppointments,
} from "@/lib/appointments/calendar";
import { addDaysToKey, getLocalDateKey } from "@/lib/appointments/date";
import { formatDateKey } from "@/lib/appointments/format";
import {
  type AgendaAppointment,
  type AgendaStaff,
  type AgendaTimeOff,
} from "@/lib/appointments/queries";

interface AgendaWeekViewProps {
  appointments: AgendaAppointment[];
  timeOff: AgendaTimeOff[];
  staff: AgendaStaff[];
  startKey: string;
  endKey: string;
  timeZone: string;
  caption: string;
  onSelectAppointment?: (appointment: AgendaAppointment) => void;
}

export function AgendaWeekView({
  appointments,
  timeOff,
  staff,
  startKey,
  endKey,
  timeZone,
  caption,
  onSelectAppointment,
}: AgendaWeekViewProps) {
  const days: string[] = [];
  for (
    let cursor = startKey;
    cursor < endKey && days.length < 7;
    cursor = addDaysToKey(cursor, 1)
  ) {
    days.push(cursor);
  }

  const byDay = new Map<string, AgendaAppointment[]>();
  for (const appointment of appointments) {
    const key = getLocalDateKey(new Date(appointment.startsAt), timeZone);
    const list = byDay.get(key) ?? [];
    list.push(appointment);
    byDay.set(key, list);
  }

  const timeOffByDay = new Map<string, AgendaTimeOff[]>();
  for (const entry of timeOff) {
    const key = getLocalDateKey(new Date(entry.startsAt), timeZone);
    const list = timeOffByDay.get(key) ?? [];
    list.push(entry);
    timeOffByDay.set(key, list);
  }

  const staffInfo = new Map(
    staff.map((member, index) => [
      member.id,
      { label: member.label, colorIndex: index },
    ])
  );

  const gridStyle = {
    gridTemplateColumns: `60px repeat(${days.length}, minmax(140px, 1fr))`,
    minWidth: 60 + Math.max(days.length, 1) * 140,
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium capitalize text-muted-foreground">
          {caption}
        </p>
        <CalendarLegend />
      </div>

      <Card className="min-h-0 min-w-0 flex-1 overflow-hidden py-0">
        <CardContent className="min-h-0 flex-1 overflow-auto p-0">
          <div className="min-w-full">
            <div className="sticky top-0 z-10 grid border-b bg-muted" style={gridStyle}>
              <div className="border-r px-2 py-2 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                Ora
              </div>
              {days.map((dayKey) => {
                const count = byDay.get(dayKey)?.length ?? 0;
                return (
                  <div
                    key={dayKey}
                    className="border-r px-2 py-2 last:border-r-0"
                  >
                    <p className="truncate text-xs font-semibold capitalize">
                      {formatDateKey(dayKey, "EEE d MMM", timeZone)}
                    </p>
                    <p className="text-[10px] text-muted-foreground tabular-nums">
                      {count} {count === 1 ? "appuntamento" : "appuntamenti"}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="grid" style={gridStyle}>
              <CalendarTimeGutter />
              {days.map((dayKey) => {
                const laidOut = layoutAppointments(
                  byDay.get(dayKey) ?? [],
                  timeZone
                );

                return (
                  <div
                    key={dayKey}
                    className="relative border-r bg-background last:border-r-0"
                    style={{ height: CALENDAR_HEIGHT }}
                  >
                    <CalendarHourLines />
                    {(timeOffByDay.get(dayKey) ?? []).map((entry) => {
                      const position = getTimePosition(
                        entry.startsAt,
                        entry.endsAt,
                        timeZone
                      );
                      if (!position) {
                        return null;
                      }
                      return (
                        <CalendarTimeOffBlock
                          key={entry.id}
                          timeOff={entry}
                          position={position}
                          timeZone={timeZone}
                          compact
                        />
                      );
                    })}
                    {laidOut.map(({ appointment, position, lane, lanes }) => {
                      const info = appointment.staffId
                        ? staffInfo.get(appointment.staffId)
                        : undefined;

                      return (
                        <CalendarAppointmentBlock
                          key={appointment.id}
                          appointment={appointment}
                          position={position}
                          colorIndex={info?.colorIndex ?? staff.length}
                          timeZone={timeZone}
                          staffLabel={info?.label ?? "Da assegnare"}
                          showStaff
                          lane={lane}
                          lanes={lanes}
                          onSelect={onSelectAppointment}
                        />
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
