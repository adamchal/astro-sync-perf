// Server-rendered endpoint so the build is hybrid (not fully static).
export const prerender = false;

export const GET = () => new Response("ok");
