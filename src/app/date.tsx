/** @jsxImportSource ../lib/jsx */
import { router } from 'expo-router';
import { DateCard } from '../components/DateCard';
import { DatePlanner } from '../components/DatePlanner';
import { SceneScreen } from '../components/SceneScreen';
import { Card } from '../components/ui';
import { useL } from '../lib/i18n';

// Date planı kendi sayfasında: ana sayfada kartların arasında açılınca gözden kaçıyordu (çarkla aynı düzen).
export default function DateScreen() {
  const l = useL();
  return (
    <SceneScreen
      scene="date"
      title="Date"
      sub={l('Bu akşam ne yapsak? Bir plan al ya da kendi date’ini kur.', 'What shall we do tonight? Get a plan or set up your own date.')}
      onLeft={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    >
      <DatePlanner />
      <Card>
        <DateCard mode="planner" />
      </Card>
    </SceneScreen>
  );
}
