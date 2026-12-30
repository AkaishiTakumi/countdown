import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <main>
      <h1>Not Found</h1>
      <Link to='/'>ホームへ戻る</Link>
    </main>
  );
}
