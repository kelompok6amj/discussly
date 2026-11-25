import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { cacheGet, cacheSet } from '@/lib/cache';

export async function GET(req: Request, { params }: { params: { username: string } }) {
  const currentUser = await getCurrentUser();
  const uname = params.username.toLowerCase();

  const user = await prisma.user.findUnique({
    where: { username: uname },
    select: {
      id: true,
      username: true,
      displayName: true,
      bio: true,
      avatar: true,
      website: true,
      createdAt: true,
      _count: {
        select: { followers: true, following: true, posts: true },
      },
      posts: {
        orderBy: { createdAt: 'desc' },
        include: {
          _count: { select: { likes: true, replies: true, reposts: true } },
          ...(currentUser ? {
            likes: { where: { userId: currentUser.id }, select: { id: true } },
            reposts: { where: { userId: currentUser.id }, select: { id: true } },
          } : {}),
        },
      },
    },
  });

  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  let isFollowing = false;
  if (currentUser && currentUser.id !== user.id) {
    const f = await prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: currentUser.id,
          followingId: user.id,
        },
      },
    });
    isFollowing = !!f;
  }

  const formattedPosts = user.posts.map(p => ({
    ...p,
    isLiked: currentUser ? (p as any).likes?.length > 0 : false,
    isReposted: currentUser ? (p as any).reposts?.length > 0 : false,
  }));

  const cacheHeader = currentUser
    ? { 'Cache-Control': 'no-store, no-cache, must-revalidate' }
    : { 'Cache-Control': 'public, max-age=30, s-maxage=30' };

  return NextResponse.json({ user: { ...user, posts: formattedPosts }, isFollowing }, {
    headers: cacheHeader,
  });
}
