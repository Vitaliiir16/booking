import { useApiStatus } from '../api/status';

export function HomePage() {
  const { isPending, isError, data } = useApiStatus();

  return (
    <section>
      <h1>Sports centres booking</h1>
      <p role="status">
        {isPending && 'Checking API...'}
        {isError && <span className="error">API is unavailable</span>}
        {data && 'API is ready'}
      </p>
    </section>
  );
}
