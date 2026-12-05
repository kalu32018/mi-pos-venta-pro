import sql from '@/app/api/utils/sql';

export async function GET() {
  try {
    const rows = await sql`SELECT * FROM activation ORDER BY id LIMIT 1`;
    const item = rows[0];
    return Response.json({
      activated: item ? item.activated === true : false,
      plan: item?.plan ?? 'premium',
    });
  } catch (error) {
    console.error('GET activation/status:', error);
    return Response.json({ activated: false, plan: null });
  }
}
