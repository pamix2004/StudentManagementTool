// app/page.js
export default async function Page() {
  const res = await fetch('http://localhost:8080/core-service/test', {
    cache: 'force-cache' 
  });
  
  const status = res.status;
  const body = await res.text(); // Using text() to safely capture the body regardless of format

  return (
    <div>
      <h1>Status Code: {status}</h1>
      <h2>Response Body:</h2>
      <pre>{body}</pre>
    </div>
  );
}