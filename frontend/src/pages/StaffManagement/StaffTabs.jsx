import { ActivityIcon, CashIcon, CalendarIcon, ShieldIcon, UserIcon } from '../../components/common/Icons.jsx';

const STAFF_TABS = [
  { id: 'list', label: 'Staff List', Icon: UserIcon, built: true },
  { id: 'shift', label: 'Shift', Icon: CalendarIcon, built: true },
  { id: 'roles', label: 'Roles & Permission', Icon: ShieldIcon, built: true },
  { id: 'payroll', label: 'Payroll', Icon: CashIcon, built: true, ownerOnly: true },
  { id: 'attendance', label: 'Attendance', Icon: ActivityIcon, built: true },
];

export default function StaffTabs({ activeTab, onChange, isOwner }) {
  return (
    <div className="staff-tabs" role="tablist" aria-label="Staff management sections">
      {STAFF_TABS.filter((tab) => !tab.ownerOnly || isOwner).map(({ id, label, Icon, built }) => (
        <button type="button" role="tab" key={id} aria-selected={activeTab === id} aria-disabled={!built}
          disabled={!built} className={`staff-tab${activeTab === id ? ' is-active' : ''}`}
          onClick={() => built && onChange(id)}>
          <Icon size={14} />{label}
        </button>
      ))}
    </div>
  );
}
