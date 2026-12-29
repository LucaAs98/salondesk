import {
  CalendarAppointmentBlock,
  CalendarHourLines,
  CalendarLegend,
  CalendarStaffLabel,
  CalendarTimeGutter,
  CalendarTimeOffBlock,
} from "@/components/appointments/calendar-parts";
import { Card, CardContent } from "@/components/ui/card";
import {
  CALENDAR_HEIGHT,
  getTimePosition,
  layoutAppointments,
} from "@/lib/appointments/calendar";
import { getLocalDateKey } from "@/lib/appointments/date";
import {
  type AgendaAppointment,
  type AgendaStaff,
  type AgendaTimeOff,
} from "@/lib/appointments/queries";

interface AgendaDayViewProps {
  appointments: AgendaAppointment[];
  timeOff: AgendaTimeOff[];
  staff: AgendaStaff[];
  dateKey: string;
  timeZone: string;
  caption: string;
  onSelectAppointment?: (appointment: AgendaAppointment) => void;
}

interface CalendarColumn {
  id: string;
  label: string;
  colorIndex: number;
}

const UNASSIGNED_ID = "__unassigned";

export function AgendaDayView({
  appointments,
  timeOff,
  staff,
  dateKey,
  timeZone,
  caption,
  onSelectAppointment,
}: AgendaDayViewProps) {
  const dayAppointments = appointments.filter(
    (appointment) =>
      getLocalDateKey(new Date(appointment.startsAt), timeZone) === dateKey
  );
  const dayTimeOff = timeOff.filter(
    (entry) =>
      getLocalDateKey(new Date(entry.startsAt), timeZone) === dateKey
  );

  const knownStaffIds = new Set(staff.map((member) => member.id));
  const hasUnassigned = dayAppointments.some(
    (appointment) => !appointment.staffId || !knownStaffIds.has(appointment.staffId)
  );

  const columns: CalendarColumn[] = [
    ...staff.map((member, index) => ({
      id: member.id,
      label: member.label,
      colorIndex: index,
    })),
    ...(hasUnassigned
      ? [
          {
            id: UNASSIGNED_ID,
            label: "Da assegnare",
            colorIndex: staff.length,
          },
        ]
      : []),
  ];

  const gridStyle = {
    gridTemplateColumns: `60px repeat(${columns.length}, minmax(150px, 1fr))`,
    minWidth: 60 + Math.max(columns.length, 1) * 150,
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
            <div
              className="sticky top-0 z-10 grid border-b bg-muted"
              style={gridStyle}
            >
              <div className="border-r px-2 py-2 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                Ora
              </div>
              {columns.map((column) => (
                <div
                  key={column.id}
                  className="border-r px-2 py-2 text-xs font-semibold last:border-r-0"
                >
                  <CalendarStaffLabel label={column.label} />
                </div>
              ))}
            </div>

            <div className="grid" style={gridStyle}>
              <CalendarTimeGutter />
              {columns.map((column) => {
                const columnAppointments = dayAppointments.filter((appointment) =>
                  column.id === UNASSIGNED_ID
                    ? !appointment.staffId ||
                      !knownStaffIds.has(appointment.staffId)
                    : appointment.staffId === column.id
                );
                const laidOut = layoutAppointments(columnAppointments, timeZone);
                const columnTimeOff = dayTimeOff.filter((entry) =>
                  column.id === UNASSIGNED_ID
                    ? !entry.membershipId || !knownStaffIds.has(entry.membershipId)
                    : entry.membershipId === column.id
                );

                return (
                  <div
                    key={column.id}
                    className="relative border-r bg-background last:border-r-0"
                    style={{ height: CALENDAR_HEIGHT }}
                  >
                    <CalendarHourLines />
                    {columnTimeOff.map((entry) => {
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
                        />
                      );
                    })}
                    {laidOut.map(({ appointment, position, lane, lanes }) => (
                      <CalendarAppointmentBlock
                        key={appointment.id}
                        appointment={appointment}
                        position={position}
                        colorIndex={column.colorIndex}
                        timeZone={timeZone}
                        staffLabel={column.label}
                        lane={lane}
                        lanes={lanes}
                        onSelect={onSelectAppointment}
                      />
                    ))}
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
