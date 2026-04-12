import React from "react";
import { ChildItem } from "../Sidebaritems";
import { Sidebar } from "flowbite-react";
import { Icon } from "@iconify/react";
import { Link, useLocation } from "react-router";
import { getCurrentUser } from "../../../../utils/api/authService";

type Role = 'admin' | 'manager' | 'contributor';

const ROLE_HIERARCHY: Record<Role, number> = {
  admin: 3,
  manager: 2,
  contributor: 1,
};

const ROLE_KEYS: Role[] = ['admin', 'manager', 'contributor'];

interface NavItemsProps {
  item: ChildItem;
}

const NavItems: React.FC<NavItemsProps> = ({ item }) => {
  const location = useLocation();
  const pathname = location.pathname;
  const currentUser = getCurrentUser();
  const rawRole = (currentUser?.user?.role || '').toLowerCase();
  const normalizedRole = ROLE_KEYS.includes(rawRole as Role) ? (rawRole as Role) : null;

  if (item.requiredRole) {
    const requiredLevel = ROLE_HIERARCHY[item.requiredRole];
    const userLevel = normalizedRole ? ROLE_HIERARCHY[normalizedRole] : 0;
    if (userLevel < requiredLevel) {
      return null;
    }
  }

  return (
    <>
      <Sidebar.Item
        to={item.url}
        as={Link}
        className={`${
          item.url == pathname
            ? "text-white bg-primary rounded-xl  hover:text-white hover:bg-primary dark:hover:text-white shadow-btnshdw active"
            : "text-link bg-transparent group/link "
        } `}
      >
        <span className="flex gap-3 align-center items-center">
          {item.icon ? (
            <Icon icon={item.icon} className={`${item.color}`} height={18} />
          ) : (
            <span
              className={`${
                item.url == pathname
                  ? "dark:bg-white rounded-full mx-1.5 group-hover/link:bg-primary !bg-primary h-[6px] w-[6px]"
                  : "h-[6px] w-[6px] bg-black/40 dark:bg-white rounded-full mx-1.5 group-hover/link:bg-primary"
              } `}
            ></span>
          )}
          <span
            className={`max-w-36 overflow-hidden`}
          >
            {item.name}
          </span>
        </span> 
      </Sidebar.Item>
    </>
  );
};

export default NavItems;
