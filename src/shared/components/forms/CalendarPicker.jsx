import { forwardRef, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Icon } from '@iconify/react';
import calendarIcon from '@iconify-icons/lucide/calendar-days';
import clockIcon from '@iconify-icons/lucide/clock-3';
import {
  addDays,
  addMonths,
  dateValue,
  dayCount,
  displayDate,
  formatTime,
  parseDate,
  parseDisplayDate,
  parseDisplayTime,
  parseTime,
  shiftLength,
  timeValue,
} from '@/shared/components/forms/calendarUtils';
import './calendar-picker.css';

const modes = [
  'date',
  'date-range',
  'month',
  'multi-month',
  'year',
  'payroll',
  'time',
  'date-time',
];
const monthNames = Array.from({ length: 12 }, (_, month) =>
  new Intl.DateTimeFormat('en', { month: 'short' }).format(new Date(2024, month, 1)),
);
const emptyRange = { start: '', end: '' };
const pad = (value) => String(value).padStart(2, '0');

function validateValue(mode, value) {
  if (value === undefined || value === null || value === '') return;
  const validMonth = (month) => typeof month === 'string' && Boolean(parseDate(`${month}-01`));
  let valid;
  if (mode === 'date') valid = typeof value === 'string' && Boolean(parseDate(value));
  else if (mode === 'date-range') {
    valid =
      typeof value === 'object' &&
      !Array.isArray(value) &&
      (!value.start || Boolean(parseDate(value.start))) &&
      (!value.end || Boolean(parseDate(value.end))) &&
      (!value.start || !value.end || value.start <= value.end);
  } else if (mode === 'month' || mode === 'payroll') valid = validMonth(value);
  else if (mode === 'multi-month') valid = Array.isArray(value) && value.every(validMonth);
  else if (mode === 'year') valid = typeof value === 'string' && /^\d{4}$/.test(value);
  else if (mode === 'time') valid = typeof value === 'string' && parseTime(value) !== null;
  else {
    const parts = typeof value === 'string' ? value.split('T') : [];
    valid = parts.length === 2 && Boolean(parseDate(parts[0])) && parseTime(parts[1]) !== null;
  }
  if (!valid) throw new Error(`Invalid value for calendar mode: ${mode}`);
}

function monthLabel(value) {
  const date = parseDate(`${value}-01`);
  return date ? `${monthNames[date.getMonth()]} ${date.getFullYear()}` : '';
}

function displayValue(mode, value, timeFormat) {
  if (!value) return '';
  if (mode === 'date') return displayDate(value);
  if (mode === 'date-range') {
    return value.start && value.end
      ? `${displayDate(value.start)} – ${displayDate(value.end)}`
      : '';
  }
  if (mode === 'month' || mode === 'payroll') return monthLabel(value);
  if (mode === 'multi-month') return value.map(monthLabel).filter(Boolean).join(', ');
  if (mode === 'year') return String(value);
  if (mode === 'time') return formatTime(value, timeFormat);
  if (mode === 'date-time') {
    const [date, time] = value.split('T');
    return parseDate(date) && parseTime(time) !== null
      ? `${displayDate(date)}, ${formatTime(time, timeFormat)}`
      : '';
  }
  return '';
}

function initialDraft(mode, value) {
  if (mode === 'date-range') return value ? { ...value } : { ...emptyRange };
  if (mode === 'multi-month') return value ? [...value] : [];
  if (mode === 'date-time') {
    const [date = '', time = ''] = (value || '').split('T');
    return { date, time };
  }
  return value || '';
}

function initialDate(mode, value) {
  const candidate =
    mode === 'date-range'
      ? value?.start
      : mode === 'multi-month'
        ? value?.[0]
        : mode === 'date-time'
          ? value?.split('T')[0]
          : value;
  const text = typeof candidate === 'string' ? candidate : '';
  const iso = text.length === 4 ? `${text}-01-01` : text.length === 7 ? `${text}-01` : text;
  return parseDate(iso) || new Date();
}

function MonthGrid({ month, selected, range, onSelect, onNavigate, isDisabled, holidays, today }) {
  const daysRef = useRef(null);
  const first = new Date(month.getFullYear(), month.getMonth(), 1, 12);
  const firstVisible = addDays(first, -((first.getDay() + 6) % 7));
  const dates = Array.from({ length: 42 }, (_, index) => addDays(firstVisible, index));
  const title = first.toLocaleDateString('en', { month: 'long', year: 'numeric' });

  function navigateDay(event, date) {
    const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (!(event.key in offsets)) return;
    event.preventDefault();
    let target = addDays(date, offsets[event.key]);
    for (let index = 0; index < 42; index += 1) {
      const next = dateValue(target);
      if (!isDisabled(next)) {
        const button = daysRef.current?.querySelector(`[data-date="${next}"]`);
        if (button) button.focus();
        else {
          onNavigate(target);
          requestAnimationFrame(() =>
            daysRef.current?.querySelector(`[data-date="${next}"]`)?.focus(),
          );
        }
        break;
      }
      target = addDays(target, Math.sign(offsets[event.key]));
    }
  }

  return (
    <div className="calendar-picker__month">
      <strong className="calendar-picker__month-title">{title}</strong>
      <div className="calendar-picker__week" aria-hidden="true">
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="calendar-picker__days" ref={daysRef} role="group" aria-label={title}>
        {dates.map((date) => {
          const iso = dateValue(date);
          const isSelected = selected === iso || range?.start === iso || range?.end === iso;
          const inRange = range?.start && range?.end && iso > range.start && iso < range.end;
          const holiday = holidays.includes(iso);
          return (
            <button
              key={iso}
              type="button"
              data-date={iso}
              className={[
                'calendar-picker__day',
                date.getMonth() !== first.getMonth() && 'is-outside',
                isSelected && 'is-selected',
                inRange && 'is-in-range',
                iso === today && 'is-today',
                holiday && 'is-holiday',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-label={`${date.toLocaleDateString('en-GB', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}${holiday ? ', holiday' : ''}`}
              aria-pressed={Boolean(isSelected)}
              disabled={isDisabled(iso)}
              onClick={() => onSelect(iso)}
              onKeyDown={(event) => navigateDay(event, date)}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TimePanel({ value, onChange, timeFormat, minuteStep }) {
  const hoursRef = useRef(null);
  const minutesRef = useRef(null);
  const current = parseTime(value);
  const hour = current === null ? null : Math.floor(current / 60);
  const minute = current === null ? null : current % 60;
  const period = hour !== null && hour >= 12 ? 'PM' : 'AM';
  const hours =
    timeFormat === 12
      ? Array.from({ length: 12 }, (_, i) => i + 1)
      : Array.from({ length: 24 }, (_, i) => i);

  useEffect(() => {
    for (const column of [hoursRef.current, minutesRef.current]) {
      const selected = column?.querySelector('[aria-pressed="true"]');
      if (selected) {
        column.scrollTop = selected.offsetTop - column.offsetTop - column.clientHeight / 2;
      }
    }
  }, [hour, minute, timeFormat]);

  return (
    <div className="calendar-picker__time">
      <div className="calendar-picker__time-column" role="group" aria-label="Hour">
        <span>HR</span>
        <div className="calendar-picker__time-options" ref={hoursRef}>
          {hours.map((number) => {
            const hour24 = timeFormat === 12 ? (number % 12) + (period === 'PM' ? 12 : 0) : number;
            return (
              <button
                type="button"
                key={number}
                className={hour === hour24 ? 'is-selected' : undefined}
                aria-pressed={hour === hour24}
                onClick={() => onChange(timeValue(hour24, minute ?? 0))}
              >
                {pad(number)}
              </button>
            );
          })}
        </div>
      </div>
      <div className="calendar-picker__time-column" role="group" aria-label="Minute">
        <span>MIN</span>
        <div className="calendar-picker__time-options" ref={minutesRef}>
          {Array.from({ length: 60 / minuteStep }, (_, index) => index * minuteStep).map(
            (number) => (
              <button
                type="button"
                key={number}
                className={minute === number ? 'is-selected' : undefined}
                aria-pressed={minute === number}
                onClick={() => onChange(timeValue(hour ?? 0, number))}
              >
                {pad(number)}
              </button>
            ),
          )}
        </div>
      </div>
      {timeFormat === 12 ? (
        <div className="calendar-picker__time-column" role="group" aria-label="AM or PM">
          <span>&nbsp;</span>
          {['AM', 'PM'].map((item) => (
            <button
              type="button"
              key={item}
              className={current !== null && period === item ? 'is-selected' : undefined}
              aria-pressed={current !== null && period === item}
              onClick={() =>
                onChange(timeValue(((hour ?? 0) % 12) + (item === 'PM' ? 12 : 0), minute ?? 0))
              }
            >
              {item}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function rangePreset(name, today) {
  const now = parseDate(today);
  const monday = addDays(now, -((now.getDay() + 6) % 7));
  const first = new Date(now.getFullYear(), now.getMonth(), 1, 12);
  if (name === 'Today') return { start: today, end: today };
  if (name === 'This week') return { start: dateValue(monday), end: dateValue(addDays(monday, 6)) };
  if (name === 'Next 7 days') return { start: today, end: dateValue(addDays(now, 6)) };
  if (name === 'This month')
    return { start: dateValue(first), end: dateValue(addDays(addMonths(first, 1), -1)) };
  const previous = addMonths(first, -1);
  return { start: dateValue(previous), end: dateValue(addDays(first, -1)) };
}

export const CalendarPicker = forwardRef(function CalendarPicker(
  {
    mode = 'date',
    label,
    value,
    onChange,
    onBlur,
    onValidityChange,
    name,
    required = false,
    disabled = false,
    error,
    hint,
    min,
    max,
    isDateDisabled,
    holidays = [],
    getPayrollMonthStatus,
    timeFormat = 12,
    minuteStep = 15,
    id: suppliedId,
    'aria-label': ariaLabel,
  },
  forwardedRef,
) {
  if (!modes.includes(mode)) throw new Error(`Unsupported calendar mode: ${mode}`);
  if (![12, 24].includes(timeFormat)) throw new Error('timeFormat must be 12 or 24.');
  if (![1, 5, 15].includes(minuteStep)) throw new Error('minuteStep must be 1, 5, or 15.');
  if (mode === 'payroll' && typeof getPayrollMonthStatus !== 'function') {
    throw new Error('Payroll mode requires getPayrollMonthStatus.');
  }
  if ((min && !parseDate(min)) || (max && !parseDate(max)) || (min && max && min > max)) {
    throw new Error('Calendar bounds must be valid, ordered ISO dates.');
  }
  if (!Array.isArray(holidays) || holidays.some((date) => !parseDate(date))) {
    throw new Error('Calendar holidays must be an array of ISO dates.');
  }
  validateValue(mode, value);
  const generatedId = useId();
  const id = suppliedId || generatedId;
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const popupRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => initialDraft(mode, value));
  const [visibleMonth, setVisibleMonth] = useState(() => initialDate(mode, value));
  const [editing, setEditing] = useState(null);
  const [inputError, setInputError] = useState('');
  const [rangePresetName, setRangePresetName] = useState('Custom');
  const today = dateValue(new Date());
  const inputValue = editing === null ? displayValue(mode, value, timeFormat) : editing;
  const internalError = error || inputError;
  const editable = mode === 'date' || mode === 'time';

  useEffect(() => {
    if (!open) return undefined;
    function closeOutside(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);

  useLayoutEffect(() => {
    if (!open || disabled) return undefined;
    function positionPopup() {
      const popup = popupRef.current;
      const root = rootRef.current;
      const input = inputRef.current;
      if (!popup || !root || !input) return;
      const rootBox = root.getBoundingClientRect();
      const inputBox = input.getBoundingClientRect();
      const popupBox = popup.getBoundingClientRect();
      const below = Math.max(0, window.innerHeight - inputBox.bottom - 12);
      const above = Math.max(0, inputBox.top - 12);
      const desiredHeight = Math.min(popup.scrollHeight + 2, window.innerHeight * 0.7, 600);
      const placeAbove = below < desiredHeight && above > below;
      const height = Math.min(desiredHeight, placeAbove ? above : below);
      popup.style.maxHeight = `${height}px`;
      popup.style.top = `${
        placeAbove ? inputBox.top - rootBox.top - height - 4 : inputBox.bottom - rootBox.top + 4
      }px`;
      popup.style.left = `${
        Math.max(8, Math.min(rootBox.left, window.innerWidth - popupBox.width - 8)) - rootBox.left
      }px`;
    }
    positionPopup();
    window.addEventListener('resize', positionPopup);
    window.addEventListener('scroll', positionPopup, true);
    return () => {
      window.removeEventListener('resize', positionPopup);
      window.removeEventListener('scroll', positionPopup, true);
    };
  }, [open, disabled, mode, draft, visibleMonth]);

  function assignRef(element) {
    inputRef.current = element;
    if (typeof forwardedRef === 'function') forwardedRef(element);
    else if (forwardedRef) forwardedRef.current = element;
  }

  function openPicker() {
    setDraft(initialDraft(mode, value));
    setVisibleMonth(initialDate(mode, value));
    setRangePresetName('Custom');
    setOpen(true);
  }

  function closePicker(focus = true) {
    setOpen(false);
    if (focus) inputRef.current?.focus();
  }

  function commit(next) {
    setInputError('');
    setEditing(null);
    inputRef.current?.setCustomValidity('');
    onValidityChange?.(true);
    onChange?.(next);
    closePicker();
  }

  function disabledDate(date) {
    return Boolean((min && date < min) || (max && date > max) || isDateDisabled?.(date));
  }

  function parseInput(text) {
    if (!text.trim()) return { value: '', message: '' };
    const next = mode === 'date' ? parseDisplayDate(text) : parseDisplayTime(text, timeFormat);
    if (!next || (mode === 'date' && disabledDate(next))) {
      return {
        value: '',
        message:
          mode === 'date'
            ? 'Enter a valid allowed date as DD/MM/YYYY.'
            : `Enter a valid time in ${timeFormat === 12 ? 'hh:mm AM/PM' : 'HH:mm'} format.`,
      };
    }
    return { value: next, message: '' };
  }

  function handleInputBlur(event) {
    if (editable && editing !== null) {
      const { message } = parseInput(editing);
      setInputError(message);
      if (!message) setEditing(null);
    }
    onBlur?.(event);
  }

  function selectDay(date) {
    if (mode === 'date') commit(date);
    else if (mode === 'date-time') setDraft((current) => ({ ...current, date }));
    else {
      setRangePresetName('Custom');
      setDraft((current) => {
        if (!current.start || current.end) return { start: date, end: '' };
        return date < current.start
          ? { start: date, end: current.start }
          : { ...current, end: date };
      });
    }
  }

  const displayedYear = visibleMonth.getFullYear();
  const financialYear = displayedYear - (visibleMonth.getMonth() < 3 ? 1 : 0);
  const yearStart = 2020 + Math.floor((displayedYear - 2020) / 12) * 12;
  const rangeValid =
    mode === 'date-range' &&
    draft.start &&
    draft.end &&
    parseDate(draft.start) &&
    parseDate(draft.end) &&
    draft.start <= draft.end &&
    !disabledDate(draft.start) &&
    !disabledDate(draft.end);
  const rangeDays = rangeValid ? dayCount(draft.start, draft.end) : 0;
  const holidayCount = rangeValid
    ? new Set(holidays.filter((date) => date >= draft.start && date <= draft.end)).size
    : 0;
  const canApply =
    mode === 'date-range'
      ? rangeValid
      : mode === 'multi-month'
        ? true
        : mode === 'date-time'
          ? Boolean(
              parseDate(draft.date) && parseTime(draft.time) !== null && !disabledDate(draft.date),
            )
          : mode === 'time'
            ? parseTime(draft) !== null
            : false;

  return (
    <div
      className="field calendar-picker"
      ref={rootRef}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          event.stopPropagation();
          closePicker();
        }
      }}
    >
      {label ? (
        <label className="field__label" htmlFor={id}>
          {label}
          {required ? (
            <span className="field__required" aria-hidden="true">
              {' '}
              *
            </span>
          ) : null}
        </label>
      ) : null}
      <div className="calendar-picker__control">
        <input
          ref={assignRef}
          id={id}
          className="field__control"
          value={inputValue}
          type="text"
          placeholder={
            mode === 'date'
              ? 'DD/MM/YYYY'
              : mode === 'date-range'
                ? 'From – To'
                : mode === 'time'
                  ? timeFormat === 12
                    ? 'hh:mm AM'
                    : 'HH:mm'
                  : 'Select...'
          }
          readOnly={!editable}
          disabled={disabled}
          required={required}
          aria-label={ariaLabel}
          aria-invalid={Boolean(internalError)}
          aria-describedby={
            [hint && `${id}-hint`, internalError && `${id}-error`].filter(Boolean).join(' ') ||
            undefined
          }
          aria-expanded={open}
          aria-controls={open ? `${id}-popup` : undefined}
          aria-haspopup="dialog"
          onChange={(event) => {
            const text = event.target.value;
            const result = parseInput(text);
            setEditing(text);
            setInputError('');
            event.target.setCustomValidity(result.message);
            onValidityChange?.(!result.message);
            onChange?.(result.value);
          }}
          onBlur={handleInputBlur}
          onClick={() => {
            if (!editable && !open) openPicker();
          }}
        />
        {name ? (
          <input
            type="hidden"
            name={name}
            value={typeof value === 'string' ? value : JSON.stringify(value ?? '')}
            disabled={disabled}
          />
        ) : null}
        <button
          type="button"
          className="calendar-picker__open"
          aria-label={`Open ${label || ariaLabel || 'calendar'}`}
          disabled={disabled}
          aria-expanded={open}
          aria-controls={open ? `${id}-popup` : undefined}
          onClick={() => (open ? closePicker() : openPicker())}
        >
          <Icon icon={mode === 'time' ? clockIcon : calendarIcon} aria-hidden="true" />
        </button>
      </div>
      {hint ? (
        <span id={`${id}-hint`} className="field__hint">
          {hint}
        </span>
      ) : null}
      {internalError ? (
        <span id={`${id}-error`} className="field__error" role="alert">
          {internalError}
        </span>
      ) : null}
      {open && !disabled ? (
        <div
          id={`${id}-popup`}
          ref={popupRef}
          className={`calendar-picker__popup calendar-picker__popup--${mode}`}
          role="dialog"
          aria-label={`${label || ariaLabel || 'Calendar'} picker`}
        >
          {['date', 'date-range', 'date-time'].includes(mode) ? (
            <div className="calendar-picker__body">
              {mode === 'date-range' ? (
                <div className="calendar-picker__presets" role="group" aria-label="Quick ranges">
                  {['Today', 'This week', 'Next 7 days', 'This month', 'Last month', 'Custom'].map(
                    (preset) => (
                      <button
                        type="button"
                        key={preset}
                        className={rangePresetName === preset ? 'is-active' : undefined}
                        onClick={() => {
                          setRangePresetName(preset);
                          if (preset !== 'Custom') {
                            const next = rangePreset(preset, today);
                            setDraft(next);
                            setVisibleMonth(parseDate(next.start));
                          }
                        }}
                      >
                        {preset}
                      </button>
                    ),
                  )}
                </div>
              ) : null}
              <div>
                <div className="calendar-picker__nav">
                  <button
                    type="button"
                    aria-label="Previous month"
                    onClick={() => setVisibleMonth((current) => addMonths(current, -1))}
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    aria-label="Next month"
                    onClick={() => setVisibleMonth((current) => addMonths(current, 1))}
                  >
                    ›
                  </button>
                </div>
                <div className="calendar-picker__months">
                  {[0, ...(mode === 'date-range' ? [1] : [])].map((offset) => (
                    <MonthGrid
                      key={offset}
                      month={addMonths(visibleMonth, offset)}
                      selected={
                        mode === 'date' ? value : mode === 'date-time' ? draft.date : undefined
                      }
                      range={mode === 'date-range' ? draft : undefined}
                      onSelect={selectDay}
                      onNavigate={(date) => setVisibleMonth(addMonths(date, -offset))}
                      isDisabled={disabledDate}
                      holidays={holidays}
                      today={today}
                    />
                  ))}
                </div>
              </div>
              {mode === 'date-time' ? (
                <TimePanel
                  value={draft.time}
                  onChange={(time) => setDraft((current) => ({ ...current, time }))}
                  timeFormat={timeFormat}
                  minuteStep={minuteStep}
                />
              ) : null}
            </div>
          ) : null}
          {['month', 'multi-month', 'year', 'payroll'].includes(mode) ? (
            <>
              <div className="calendar-picker__period-nav">
                <button
                  type="button"
                  aria-label={mode === 'year' ? 'Previous years' : 'Previous year'}
                  onClick={() =>
                    setVisibleMonth((current) => addMonths(current, mode === 'year' ? -144 : -12))
                  }
                >
                  ‹
                </button>
                <strong>
                  {mode === 'year'
                    ? `${yearStart} – ${yearStart + 11}`
                    : mode === 'payroll'
                      ? `FY ${financialYear}–${String(financialYear + 1).slice(-2)}`
                      : displayedYear}
                </strong>
                <button
                  type="button"
                  aria-label={mode === 'year' ? 'Next years' : 'Next year'}
                  onClick={() =>
                    setVisibleMonth((current) => addMonths(current, mode === 'year' ? 144 : 12))
                  }
                >
                  ›
                </button>
              </div>
              <div
                className="calendar-picker__periods"
                role="group"
                aria-label={mode === 'year' ? 'Years' : 'Months'}
              >
                {Array.from({ length: 12 }, (_, index) => {
                  const year =
                    mode === 'year'
                      ? yearStart + index
                      : mode === 'payroll'
                        ? financialYear + Math.floor((index + 3) / 12)
                        : displayedYear;
                  const month = mode === 'payroll' ? (index + 3) % 12 : index;
                  const period = mode === 'year' ? String(year) : `${year}-${pad(month + 1)}`;
                  const status = mode === 'payroll' ? getPayrollMonthStatus?.(period) : undefined;
                  if (
                    mode === 'payroll' &&
                    getPayrollMonthStatus &&
                    !['open', 'closed', 'future'].includes(status)
                  )
                    throw new Error(`Invalid payroll month status: ${status}`);
                  const unavailable =
                    status === 'closed' ||
                    status === 'future' ||
                    (min && (mode === 'year' ? `${period}-12-31` : `${period}-31`) < min) ||
                    (max && (mode === 'year' ? `${period}-01-01` : `${period}-01`) > max);
                  const selected =
                    mode === 'multi-month' ? draft.includes(period) : value === period;
                  const isCurrent =
                    mode === 'year' ? period === today.slice(0, 4) : period === today.slice(0, 7);
                  return (
                    <button
                      type="button"
                      key={period}
                      disabled={Boolean(unavailable)}
                      aria-label={`${mode === 'year' ? period : `${monthNames[month]} ${year}`}${status === 'closed' ? ', closed' : status === 'future' ? ', not open yet' : ''}`}
                      aria-pressed={selected}
                      className={`${selected ? 'is-selected ' : ''}${isCurrent ? 'is-today' : ''}`.trim()}
                      onClick={() => {
                        if (mode === 'multi-month')
                          setDraft((current) =>
                            current.includes(period)
                              ? current.filter((entry) => entry !== period)
                              : [...current, period].sort(),
                          );
                        else commit(period);
                      }}
                    >
                      {mode === 'year' ? period : monthNames[month]}
                    </button>
                  );
                })}
              </div>
              {mode === 'payroll' && getPayrollMonthStatus ? (
                <p className="calendar-picker__note">
                  Closed periods are locked; future periods are not open yet.
                </p>
              ) : null}
            </>
          ) : null}
          {mode === 'time' ? (
            <TimePanel
              value={draft}
              onChange={setDraft}
              timeFormat={timeFormat}
              minuteStep={minuteStep}
            />
          ) : null}
          {mode === 'date-range' && draft.start && draft.end && !rangeValid ? (
            <p className="calendar-picker__error" role="alert">
              Choose a valid range within the allowed dates.
            </p>
          ) : null}
          <div className="calendar-picker__footer">
            {mode === 'date' ? (
              <>
                <button type="button" disabled={disabledDate(today)} onClick={() => commit(today)}>
                  Today
                </button>
                <button type="button" onClick={() => commit('')}>
                  Clear
                </button>
              </>
            ) : mode === 'time' ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    setDraft(timeValue(now.getHours(), now.getMinutes()));
                  }}
                >
                  Now
                </button>
                <button type="button" onClick={() => closePicker()}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="calendar-picker__apply"
                  disabled={!canApply}
                  onClick={() => commit(draft)}
                >
                  Apply
                </button>
              </>
            ) : ['date-range', 'multi-month', 'date-time'].includes(mode) ? (
              <>
                <span>
                  {mode === 'date-range' && rangeDays
                    ? `${rangeDays} day${rangeDays === 1 ? '' : 's'}${holidays.length ? ` (${holidayCount} holiday${holidayCount === 1 ? '' : 's'})` : ''}`
                    : mode === 'multi-month'
                      ? `${draft.length} month${draft.length === 1 ? '' : 's'}`
                      : ''}
                </span>
                <button type="button" onClick={() => closePicker()}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="calendar-picker__apply"
                  disabled={!canApply}
                  onClick={() =>
                    commit(mode === 'date-time' ? `${draft.date}T${draft.time}` : draft)
                  }
                >
                  Apply
                </button>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
});

export const TimeRangePicker = forwardRef(function TimeRangePicker(
  {
    label,
    value = emptyRange,
    onChange,
    onBlur,
    onValidityChange,
    name,
    timeFormat = 12,
    minuteStep = 15,
    disabled,
    error,
    required = false,
    startLabel = 'Shift start',
    endLabel = 'Shift end',
  },
  ref,
) {
  const inputValidity = useRef({ start: true, end: true });
  const length = shiftLength(value.start, value.end);
  const same = value.start && value.end && value.start === value.end;
  function reportValidity(next) {
    onValidityChange?.(
      inputValidity.current.start &&
        inputValidity.current.end &&
        !(next.start && next.end && next.start === next.end),
    );
  }
  function update(field, nextValue) {
    const next = { ...value, [field]: nextValue };
    onChange?.(next);
    reportValidity(next);
  }
  return (
    <fieldset className="calendar-picker__time-range">
      {label ? <legend className="field__label">{label}</legend> : null}
      {name ? (
        <input type="hidden" name={name} value={JSON.stringify(value)} disabled={disabled} />
      ) : null}
      <div className="calendar-picker__time-range-fields">
        <CalendarPicker
          mode="time"
          label={startLabel}
          value={value.start}
          onChange={(start) => update('start', start)}
          onValidityChange={(valid) => {
            inputValidity.current.start = valid;
          }}
          onBlur={onBlur}
          ref={ref}
          required={required}
          timeFormat={timeFormat}
          minuteStep={minuteStep}
          disabled={disabled}
        />
        <span aria-hidden="true">→</span>
        <CalendarPicker
          mode="time"
          label={endLabel}
          value={value.end}
          onChange={(end) => update('end', end)}
          onValidityChange={(valid) => {
            inputValidity.current.end = valid;
          }}
          onBlur={onBlur}
          required={required}
          timeFormat={timeFormat}
          minuteStep={minuteStep}
          disabled={disabled}
          error={error || (same ? 'End time must be different from start time.' : undefined)}
        />
      </div>
      {length ? (
        <p className="calendar-picker__note">
          Shift length: {Math.floor(length.minutes / 60)}h {pad(length.minutes % 60)}m
          {length.overnight ? ' · +1 day' : ''}
        </p>
      ) : null}
    </fieldset>
  );
});
