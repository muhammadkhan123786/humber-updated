"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import AdminDashboard from "./components/admindashboard/AdminDashboard";
import TechnicianDashboard from "./techniciandashboard/components/TechnicianDashboard";

export default function Dashboard() {
    const [roleId, setRoleId] = useState<number | null>(null);
    const router = useRouter();

    useEffect(() => {
        const storedRole = localStorage.getItem("roleId");
        setTimeout(() => setRoleId(storedRole ? Number(storedRole) : null), 0);
    }, []);

    useEffect(() => {
        if (roleId === 3) router.replace("/dashboard/customerDashboard");
        if (roleId === 4) router.replace("/dashboard/riders");
    }, [roleId, router]);

    if (roleId === null) return <p>Loading...</p>;
    if (roleId === 1) return <AdminDashboard />;
    if (roleId === 2) return <TechnicianDashboard />;
    if (roleId === 3 || roleId === 4) return <p>Redirecting...</p>;
    return <h1>Unknown role.</h1>;
}
