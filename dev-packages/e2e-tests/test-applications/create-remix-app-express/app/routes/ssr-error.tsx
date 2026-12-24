export default function SSRError() {
  const data = ['err'].map(() => {
    throw new Error('BugTrack SSR Test Error');
  });

  return <div>{data}</div>;
}
