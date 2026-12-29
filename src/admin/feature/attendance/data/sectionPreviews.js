import circleAlert from '@iconify-icons/lucide/circle-alert';
import clock from '@iconify-icons/lucide/clock';
import creditCard from '@iconify-icons/lucide/credit-card';
import fileText from '@iconify-icons/lucide/file-text';
import fingerprint from '@iconify-icons/lucide/fingerprint';
import history from '@iconify-icons/lucide/history';
import lock from '@iconify-icons/lucide/lock';
import refreshCw from '@iconify-icons/lucide/refresh-cw';
import sparkles from '@iconify-icons/lucide/sparkles';
import trendingUp from '@iconify-icons/lucide/trending-up';
import triangleAlert from '@iconify-icons/lucide/triangle-alert';
import users from '@iconify-icons/lucide/users';

export const attendanceSectionPreviews = {
  operations: {
    title: 'Attendance operations',
    description:
      'The everyday work: who is in, what is missing and which requests need a decision.',
    lockedTitle: 'Operations opens after go-live',
    lockedDescription:
      'Finish the setup steps and pick a tracking start date. Today and all requests will show here.',
    listDescription: 'Used every day by HR and, for their own team, by reporting managers',
    items: [
      {
        title: 'Today',
        description: 'Present, absent, late, on leave and missing punches right now.',
        frequency: 'Daily',
        icon: clock,
      },
      {
        title: 'Attendance register',
        description: 'One row per employee, one column per day. Open a day to see its punches.',
        frequency: 'Daily',
        icon: users,
      },
      {
        title: 'Requests to approve',
        description:
          'Missing punch fixes, regularization, work from home, outdoor duty and shift changes.',
        frequency: 'Daily',
        icon: circleAlert,
      },
      {
        title: 'Overtime and comp off',
        description: 'Approve extra hours. Each hour is paid or given as comp off, never both.',
        frequency: 'Weekly',
        icon: trendingUp,
      },
      {
        title: 'Device health',
        description: 'See which devices stopped sending punches and sync them again.',
        frequency: 'When needed',
        icon: fingerprint,
      },
    ],
    alert: {
      title: 'Leave is requested and approved in Leave, not here',
      description:
        'Approved leave shows up in the register by itself, so nobody is marked absent on a leave day.',
    },
  },
  processing: {
    title: 'Attendance processing',
    description:
      'Turns raw punches into final days, then closes the month and sends it to payroll.',
    lockedTitle: 'Processing opens after go-live',
    lockedDescription: 'There is nothing to calculate until punches come in.',
    listDescription: 'Used by HR near the end of each payroll period',
    items: [
      {
        title: 'Daily calculation',
        description:
          'The system applies the shift, breaks, grace, holidays and approved requests to each day. It runs every night.',
        frequency: 'Automatic',
        icon: refreshCw,
      },
      {
        title: 'Exceptions to clear',
        description: 'Days the system could not finish, for example a missing punch or no shift.',
        frequency: 'Weekly',
        icon: triangleAlert,
      },
      {
        title: 'Recalculate',
        description: 'Run a day or an employee again after a correction. The old result is kept.',
        frequency: 'When needed',
        icon: history,
      },
      {
        title: 'Close the period',
        description: 'Lock the month once every mandatory check passes.',
        frequency: 'Monthly',
        icon: lock,
      },
      {
        title: 'Send to payroll',
        description:
          'Payable days, unpaid days, approved overtime and adjustments go to Payroll once.',
        frequency: 'Monthly',
        icon: creditCard,
      },
    ],
    alert: {
      title: 'Nothing changes after a period is closed',
      description:
        'Payroll reads the locked numbers only. Late corrections go into the next period as adjustments.',
    },
  },
  analytics: {
    title: 'Attendance analytics',
    description: 'Trends and reports for HR and leadership. Nothing here changes a record.',
    lockedTitle: 'Analytics opens after go-live',
    lockedDescription: 'Reports need at least one processed day. Trends need one closed period.',
    listDescription: 'Used by HR and leadership to plan',
    items: [
      {
        title: 'Reports',
        description:
          'Daily, monthly, late coming, missing punch, overtime, comp off and payroll reconciliation.',
        frequency: 'Export',
        icon: fileText,
      },
      {
        title: 'Trends',
        description: 'Absence, late coming and overtime by department, entity and site.',
        frequency: 'Monthly',
        icon: trendingUp,
      },
      {
        title: 'AI insights',
        description:
          'Points out unusual patterns for a person to review. It never marks or deducts.',
        frequency: 'Review',
        icon: sparkles,
      },
    ],
  },
};
