import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { safeErrorMessage } from '@/lib/security';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ username: string }> }) {
  try {
    const { username } = await params;
    const currentUser = await getCurrentUser();
    const uname = username.toLowerCase();

    const user = await prisma.user.findUnique({
      where: { username: uname },
      select: {
        id: true, username: true, displayName: true, bio: true, avatar: true, website: true, createdAt: true, isSuspended: true,
        _count: { select: { followers: true, following: true, posts: true } },
        posts: {
          where: { parentPostId: null },
          orderBy: { createdAt: 'desc' },
          take: 30,
          include: {
            author: { select: { id: true, username: true, displayName: true, avatar: true } },
            _count: { select: { likes: true, replies: true, reposts: true } },
            ...(currentUser ? {
              likes: { where: { userId: currentUser.id }, select: { id: true } },
              reposts: { where: { userId: currentUser.id }, select: { id: true } },
              bookmarks: { where: { userId: currentUser.id }, select: { id: true } },
            } : {}),
          },
        },
      },
    });

    if (!user || user.isSuspended) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    let isFollowing = false;
    if (currentUser && currentUser.id !== user.id) {
      const f = await prisma.follow.findUnique({
        where: { followerId_followingId: { followerId: currentUser.id, followingId: user.id } },
        select: { id: true },
      });
      isFollowing = !!f;
    }

    const formattedPosts = user.posts.map((p: any) => ({
      ...p,
      isLiked: currentUser ? p.likes?.length > 0 : false,
      isReposted: currentUser ? p.reposts?.length > 0 : false,
      isBookmarked: currentUser ? p.bookmarks?.length > 0 : false,
    }));
    const { isSuspended: _s, ...safeUser } = user;

    const cacheHeader = currentUser
      ? { 'Cache-Control': 'no-store, no-cache, must-revalidate' }
      : { 'Cache-Control': 'public, max-age=30, s-maxage=30' };

    return NextResponse.json({ user: { ...safeUser, posts: formattedPosts }, isFollowing }, { headers: cacheHeader });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500 });
  }
}
