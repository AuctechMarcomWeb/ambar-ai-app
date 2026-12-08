import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { normalizeRole, ROLE_LABEL, visibleFor } from '../utils/workflow';
import { getPrimaryRole } from '../config/roles';

// Re-render every `ms` so SLA timers stay live.
export const useNow = (ms = 15000) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
};

// Logged-in user + normalized workflow role + workflow state.
const useWorkflow = () => {
  const user = useSelector(s => s.user?.user);
  const wf = useSelector(s => s.workflow);
  const me = normalizeRole(getPrimaryRole(user));
  const myNotifications = wf.notifications.filter(n => visibleFor(n, me));
  return {
    ...wf,
    user,
    me,
    meLabel: ROLE_LABEL[me],
    userName: user?.name || ROLE_LABEL[me],
    myNotifications,
  };
};

export default useWorkflow;
