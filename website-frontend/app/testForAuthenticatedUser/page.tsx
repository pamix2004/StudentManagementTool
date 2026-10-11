// app/page.js
import { Suspense } from 'react';
import { cookies } from 'next/headers';

async function UserData() {
  // 1. Get the cookies (Note: await is required in Next.js 15+)
  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value;

  // 2. Pass the token into the headers
  const res = await fetch('http://localhost:8080/core-service/testForAuthenticatedUsers', {
    cache: 'no-store', // Crucial: prevents serving cached private data to other users
    headers: {
      'Authorization': `Bearer ${token || ''}`
    }
  });

  const status = res.status;
  const body = await res.text();

  return (
    <>
      <h1>Status Code: {status}</h1>
      <h2>Response Body:</h2>
      <pre>{body}</pre>
    </>
  );
}

export default function Page() {
  return (
    <div>
      <Suspense fallback={<p>Loading user data...</p>}>
        <UserData />
      </Suspense>
    </div>
  );
}