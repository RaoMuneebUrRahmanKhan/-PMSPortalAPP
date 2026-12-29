import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Colors, Fonts, Radii, Spacing } from '@/theme';
import { BodyText, Heading } from './AppText';

interface AppointmentCalendarProps {
  selectedDate: string; // YYYY-MM-DD
  onSelectDate: (isoDate: string) => void;
  minDate?: string; // YYYY-MM-DD (defaults to today)
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad(monthIndex + 1)}-${pad(day)}`;
}

export function AppointmentCalendar({
  selectedDate,
  onSelectDate,
  minDate,
}: AppointmentCalendarProps) {
  const todayIso = useMemo(() => {
    const now = new Date();
    return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const effectiveMin = minDate ?? todayIso;

  const initialYearMonth = useMemo(() => {
    const [y, m] = (selectedDate || todayIso).split('-').map(Number);
    return {
      year: y || new Date().getFullYear(),
      month: m ? m - 1 : new Date().getMonth(),
    };
  }, [selectedDate, todayIso]);

  const [viewYear, setViewYear] = useState(initialYearMonth.year);
  const [viewMonth, setViewMonth] = useState(initialYearMonth.month);

  const monthLabel = useMemo(() => {
    return new Date(viewYear, viewMonth, 1).toLocaleDateString('en-PK', {
      month: 'long',
      year: 'numeric',
    });
  }, [viewYear, viewMonth]);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: ({ day: number; iso: string } | null)[] = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, iso: toIsoDate(viewYear, viewMonth, d) });
    }
    while (cells.length % 7 !== 0) {
      cells.push(null);
    }
    return cells;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const canGoPrev = useMemo(() => {
    const [minY, minM] = effectiveMin.split('-').map(Number);
    return viewYear > minY || (viewYear === minY && viewMonth > minM - 1);
  }, [effectiveMin, viewYear, viewMonth]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          onPress={handlePrevMonth}
          disabled={!canGoPrev}
          style={[styles.navBtn, !canGoPrev && styles.navBtnDisabled]}
          accessibilityLabel="Previous month"
        >
          <ChevronLeft
            size={18}
            color={canGoPrev ? Colors.ink : Colors.muted}
          />
        </Pressable>

        <Heading level="h3" uppercase={false} style={styles.monthTitle}>
          {monthLabel}
        </Heading>

        <Pressable
          onPress={handleNextMonth}
          style={styles.navBtn}
          accessibilityLabel="Next month"
        >
          <ChevronRight size={18} color={Colors.ink} />
        </Pressable>
      </View>

      <View style={styles.weekRow}>
        {WEEKDAYS.map((day) => (
          <View key={day} style={styles.weekCell}>
            <BodyText variant="caption" color={Colors.muted} style={styles.weekLabel}>
              {day}
            </BodyText>
          </View>
        ))}
      </View>

      <View style={styles.grid}>
        {calendarCells.map((cell, idx) => {
          if (!cell) {
            return <View key={`empty-${idx}`} style={styles.dayCell} />;
          }
          const isPast = cell.iso < effectiveMin;
          const isToday = cell.iso === todayIso;
          const isSelected = cell.iso === selectedDate;

          return (
            <Pressable
              key={cell.iso}
              disabled={isPast}
              onPress={() => onSelectDate(cell.iso)}
              style={[
                styles.dayCell,
                isToday && !isSelected && styles.dayToday,
                isSelected && styles.daySelected,
                isPast && styles.dayDisabled,
              ]}
            >
              <BodyText
                variant="bodySmall"
                color={
                  isSelected
                    ? Colors.goldLight
                    : isPast
                      ? Colors.muted
                      : Colors.ink
                }
                style={[
                  styles.dayNumber,
                  isSelected && styles.dayNumberSelected,
                ]}
              >
                {cell.day}
              </BodyText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.ivory,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnDisabled: {
    opacity: 0.4,
  },
  monthTitle: {
    fontFamily: Fonts.bodySemiBold,
    color: Colors.ink,
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
  },
  weekLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.2857%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.pill,
  },
  dayToday: {
    borderWidth: 1,
    borderColor: Colors.gold,
  },
  daySelected: {
    backgroundColor: Colors.obsidian,
    borderWidth: 1,
    borderColor: Colors.gold,
  },
  dayDisabled: {
    opacity: 0.35,
  },
  dayNumber: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 13,
  },
  dayNumberSelected: {
    fontFamily: Fonts.bodySemiBold,
  },
});
