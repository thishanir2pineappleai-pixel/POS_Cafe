import PayrollEntryManager from './PayrollEntryManager.jsx';
import { deductionsApi } from '../../api/payrollRewardApi.js';

export default function ManageDeductions(props) {
  return <PayrollEntryManager {...props} api={deductionsApi} title="Deduction" kind="deduction"/>;
}
