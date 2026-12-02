// One-time correction for this task's already seeded local review fixture only.
// Always invoke through environment.mjs, which checks the fixed local database marker.
const {PrismaClient}=require("@prisma/client");
const prisma=new PrismaClient();
(async()=>{
  if(process.env.DATABASE_URL!=="postgresql://product_review:local_review_only@127.0.0.1:5544/myckeo_product_review") throw new Error("Wrong fixture target");
  const [row]=await prisma.$queryRaw`SELECT shobj_description(oid,'pg_database') AS marker FROM pg_database WHERE datname=current_database()`;
  if(row.marker!=="myckeo-product-detail-premium-v1-20261201") throw new Error("Wrong fixture identity");
  for(const [oldId,id] of [["product-review-testimonial","c111111111111111111111111"],["product-review-social","c222222222222222222222222"]]) {
    if(await prisma.publicacion.findUnique({where:{id:oldId}})) await prisma.publicacion.update({where:{id:oldId},data:{id}});
  }
  console.log("Review fixture IDs now satisfy the existing public CUID contract.");
})().finally(()=>prisma.$disconnect());
