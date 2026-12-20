import { currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema"
import { eq } from "drizzle-orm";

export async function POST(req: NextRequest) {
    const user = await currentUser();
    const email = user?.primaryEmailAddress?.emailAddress;

    if (!email) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // If user already exists in DB
    const userResult = await db.select().from(users)
        .where(eq(users.email, email));

    // If not then insert new user
    if (userResult.length == 0) {
        const result = await db.insert(users).values({
            name: user?.fullName ?? "User",
            email: email,
        }).returning();

        return NextResponse.json(result[0]);
    }

    return NextResponse.json(userResult[0]);
}
// export async function POST(req:NextRequest) {
//     const user=await currentUser();

//     //If user already exist in DB
//     const userResult=await db.select().from(users)
//     .where(eq(users.email,user?.primaryEmailAddress?.emailAddress??''))

//     //If not then insert new user
//     if(userResult.length==0)
//     {
//         const result=await db.insert(users).values({
//             name:user?.fullName,
//             email:user?.primaryEmailAddress?.emailAddress,
//         }).returning();

//         return NextResponse.json(result);
//     }

//     return NextResponse.json(userResult[0]);
// }