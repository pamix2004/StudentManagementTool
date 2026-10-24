import { Suspense } from "react";
import { fetchApi } from "@/lib/apiClient";

async function TestData() {
  const res = await fetchApi("http://localhost:8080/core-service/test");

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
      <Suspense fallback={<p>Loading...</p>}>
        <TestData />
      </Suspense>
    </div>
  );
}
