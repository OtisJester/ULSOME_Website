import { getAllPostsMeta, getAllTags } from "@/lib/blog";
import BlogListClient from "@/components/BlogListClient";

export default function BlogPage() {
  const posts = getAllPostsMeta();
  const tags = getAllTags(posts);

  return <BlogListClient posts={posts} tags={tags} />;
}
