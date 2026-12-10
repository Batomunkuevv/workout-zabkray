import { getFederationReviewFeed } from '@entities/reviews/server';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const batch = params.get('batch') ?? '0';
  if (!/^\d{1,8}$/.test(batch)) return new Response(null, { status: 400 });

  try {
    const feed = await getFederationReviewFeed(params.get('source') ?? '', Number(batch));
    if (!feed) return new Response(null, { status: 404 });
    return Response.json(feed, { headers: { 'Cache-Control': 'public, max-age=300' } });
  } catch (error) {
    console.error('ReviewLab feed unavailable', error);
    return new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store', 'Retry-After': '60' } });
  }
}
