import { Suspense } from "react";
import { fetchApi } from "@/lib/apiClient";

async function TestData() {
  const res = await fetchApi("http://localhost:8080/core-service/test");

  const status = res.status;
  const body = await res.text(); // Using text() to safely capture the body regardless of format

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
      {/* fetchApi reads cookies, so with cacheComponents it must be inside Suspense */}
      <Suspense fallback={<p>Loading...</p>}>
        <TestData />
      </Suspense>
    </div>
  );
}
