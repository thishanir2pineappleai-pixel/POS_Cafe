import PayrollEntryManager from './PayrollEntryManager.jsx';
import { rewardsApi } from '../../api/payrollRewardApi.js';

export default function ManageRewards(props) {
  return <PayrollEntryManager {...props} api={rewardsApi} title="Reward" kind="reward"/>;
}
