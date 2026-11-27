import type { APIRoute, GetStaticPaths } from 'astro';
import { events, icsFor } from '../data/invitation';

export const getStaticPaths: GetStaticPaths = () => events.map((ev) => ({ params: { event: ev.id } }));

export const GET: APIRoute = ({ params }) => {
  const ev = events.find((e) => e.id === params.event)!;
  return new Response(icsFor(ev), { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
};
