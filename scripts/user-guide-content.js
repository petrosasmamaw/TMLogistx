/**
 * TMLogistx client user guide — narrative flow first, then role reference.
 * Rebuild: node scripts/build-user-guide-docx.mjs
 */

export const GUIDE = {
  title: 'TMLogistx User Guide',
  subtitle: 'How your organization moves staff from request to arrival — written for everyone, no IT background needed',

  chapters: [
    // ─── PART ONE: FULL FLOW ─────────────────────────────────────────
    {
      title: 'Part 1 — The complete journey (read this first)',
      blocks: [
        {
          type: 'part',
          text: 'PART ONE · END-TO-END FLOW',
        },
        {
          type: 'p',
          text: 'This section tells one story from the beginning: how the system is set up, how a staff member asks for a ride, how dispatch sends a car or taxi, how the driver completes the job, and how the trip is closed. Every other chapter in this document adds detail for your specific role.',
        },
        {
          type: 'h3',
          text: 'What TMLogistx is',
        },
        {
          type: 'p',
          text: 'TMLogistx is a website (portal) plus a mobile phone app. The website is for office roles: people who set up projects, register cars and drivers, and assign trips. The app is for staff who need transport and for drivers who pick them up. Everyone works on the same trip record so status stays in sync.',
        },
        {
          type: 'h3',
          text: 'Step 1 — System Admin prepares the platform',
        },
        {
          type: 'p',
          text: 'Before anyone can book a ride, a System Admin logs into the web portal and creates a project (for example a construction site or office in Bahir Dar). The project has a name, country, and city so maps and reports stay in the right place.',
        },
        {
          type: 'p',
          text: 'The admin then creates user accounts: at least one Country Director for oversight, one Logistics Coordinator to manage vehicles, one Movement Center user for dispatch, and staff and driver accounts (or the Country Director can create staff later). The admin also writes Fleet Policies so each role knows the rules. None of this is daily work for dispatch — it is done once at setup or when new people join.',
        },
        {
          type: 'h3',
          text: 'Step 2 — Movement Center registers staff and drivers',
        },
        {
          type: 'p',
          text: 'The Movement Center user opens Staff & drivers on the website. They register staff members and drivers who will use the mobile app (email, password, phone). The Country Director can still watch trips, fleet, accidents, and personal fuel but does not register staff or assign fleet — Movement Center handles both registration and dispatch.',
        },
        {
          type: 'h3',
          text: 'Step 3 — Movement Center registers vehicles; Logistics Coordinator maintains fleet',
        },
        {
          type: 'p',
          text: 'Movement Center opens the Vehicles tab and registers each company car: plate number, make, model, fuel type, and working shift (day, night, or weekend).',
        },
        {
          type: 'p',
          text: 'The Logistics Coordinator opens the same project’s Vehicles tab to view the roster and update shifts, availability (for example Available or maintenance), and expenses — they do not register new plates. Drivers sign in on the mobile app and keep GPS on so the Live map works. Without registered vehicles and drivers, Movement Center cannot assign trips from the fleet pool.',
        },
        {
          type: 'h3',
          text: 'Step 4 — Staff requests a trip on the phone',
        },
        {
          type: 'p',
          text: 'A staff member opens the TMLogistx app and goes to the Request tab. The screen shows a map and a form called Book Staff Movement. For the start point they choose My location (GPS), tap On map, or type an address manually. They set the destination the same way, check that pickup and drop-off look correct, and submit.',
        },
        {
          type: 'p',
          text: 'The trip is now PENDING. That means it is waiting in the Movement Center inbox. Staff should not call dispatch repeatedly unless it is urgent — they can wait for a notification that a fleet driver and vehicle were assigned. Staff do not use the website for this; only the app.',
        },
        {
          type: 'h3',
          text: 'Step 5 — Movement Center assigns fleet',
        },
        {
          type: 'p',
          text: 'The Movement Center user opens Dispatch on the website. They click Pending on the top summary cards to see trips that need action. They select the staff member’s request and read pickup and destination on the right side. The map shows a person pin at pickup and a destination pin where the passenger should be dropped off.',
        },
        {
          type: 'p',
          text: 'When a company car is free, they click Assign car & driver, choose vehicle and driver from the list, and confirm. The system may show suggested matches with distance and estimated minutes. If no car is available, the trip stays pending until a vehicle returns to the pool.',
        },
        {
          type: 'p',
          text: 'After assignment the status becomes ASSIGNED. Staff receive an alert and open the Active Trip tab. The assigned driver sees the job under Trips on the driver app.',
        },
        {
          type: 'h3',
          text: 'Step 6 — Driver picks up and drives',
        },
        {
          type: 'p',
          text: 'The driver opens Trips, accepts the assignment, and switches to Active. They drive to the pickup using their normal navigation tools. While the app runs with GPS on, coordinators may see the car icon move on the Live map. If the icon looks gray or stale, the driver should open the app and check location permission.',
        },
        {
          type: 'p',
          text: 'The staff member follows progress in Active Trip. When they board, they watch the driver status updates in the app. Status moves to IN_TRANSIT while the journey is underway.',
        },
        {
          type: 'h3',
          text: 'Step 7 — Trip ends',
        },
        {
          type: 'p',
          text: 'When the passenger arrives at the destination, the driver completes the trip in the app (or your process may auto-complete). Status becomes COMPLETED. Movement Center can filter Completed to review history. Staff see the trip in History on the phone. Logistics may record fuel or expenses separately if your policy requires it. Personal trips may trigger personal fuel billing shown to Country Director and admin.',
        },
        {
          type: 'callout',
          title: 'Remember the order',
          text: 'Admin & project → Master adds staff → Logistics adds cars/drivers → Staff requests → Movement assigns → Driver drives → Completed. If any step is missing (no driver registered, no dispatch user), the flow stops at PENDING.',
        },
      ],
    },
    {
      title: 'Part 1 (continued) — Status words in plain language',
      blocks: [
        {
          type: 'p',
          text: 'The same words appear on the website and on phones. You do not need to memorize codes — only understand what they mean for action.',
        },
        {
          type: 'p',
          text: 'PENDING means the staff request is in the queue and Movement Center must assign a fleet car and driver. ASSIGNED means someone is linked to the trip and staff should open Active Trip. IN_TRANSIT means the passenger is traveling. COMPLETED means the job is done.',
        },
        {
          type: 'p',
          text: 'Official Mission trips are normal work travel. Personal Trip means personal use; the portal shows a notice that fuel may be billed to the staff member after completion. All trips are dispatched with company fleet vehicles.',
        },
      ],
    },

    // ─── PART TWO: WEB PORTAL ─────────────────────────────────────────
    {
      title: 'Part 2 — Using the web portal',
      blocks: [
        {
          type: 'part',
          text: 'PART TWO · WEB PORTAL GUIDE',
        },
        {
          type: 'p',
          text: 'The web portal runs in a browser. Sign in with email and password. The left sidebar lists menu items for your role only. At the bottom of the sidebar you see your name and buttons for Account & password and Sign out. On a phone browser, use the bottom menu and More for extra items.',
        },
        {
          type: 'h3',
          text: 'Login and account',
        },
        {
          type: 'p',
          text: 'If login fails, check email spelling and caps lock. Use Forgot password? to receive a reset link by email. In Account & password you can change your password and upload a profile photo where allowed. Allow browser notifications when the yellow banner appears so Movement and Logistics staff hear about new trips.',
        },
        {
          type: 'h3',
          text: 'Movement Center — Dispatch screen',
        },
        {
          type: 'p',
          text: 'Dispatch is split into two areas. On the left is the Requests Inbox: a list of staff names, routes, badges for Official or Personal, and status. Click a row to select it. On the right is the inspector: addresses, map, buttons to assign or book taxi, and suggested vehicles when the trip is still pending.',
        },
        {
          type: 'p',
          text: 'Use the top cards to filter: All, Pending, Assigned, In transit, Completed. Start each shift with Pending. Inspect opens the map focus for that trip. After assignment you can Change Car/Driver or Cancel Assignment if you made a mistake; cancel returns the vehicle and driver to Available.',
        },
        {
          type: 'h3',
          text: 'Movement Center — Live map screen',
        },
        {
          type: 'p',
          text: 'Live map shows all vehicles and drivers in your project on one large map. It refreshes about every fifteen seconds. You see car icons for fleet GPS and can tell Available (green legend), Busy (blue), Maintenance (amber), or Offline/stale (gray). A person pin is staff pickup; a destination pin is drop-off. Green dashed lines show the planned road route; amber lines show a driver moving toward pickup. Closest drivers lists who is nearest to a pickup when you are dispatching.',
        },
        {
          type: 'h3',
          text: 'Logistics Coordinator — daily work',
        },
        {
          type: 'p',
          text: 'Live map and Trips help you monitor the project. Vehicles is where you Register vehicle and maintain the fleet roster: change shift times, set a car to Maintenance or In accident, or move a vehicle to another project. Drivers is where you register driver logins and set shift hours. Accidents records safety incidents. Expenses records fuel and maintenance spend with Record expense on that tab.',
        },
        {
          type: 'p',
          text: 'Logistics does not use the Dispatch assign buttons. If Movement Center says no cars are available, Logistics checks that vehicles are registered and marked Available with drivers assigned to the project.',
        },
        {
          type: 'h3',
          text: 'Country Director — oversight',
        },
        {
          type: 'p',
          text: 'Overview shows summary information for your assigned projects. Trips lists every movement request. Workers & staff is where you create staff mobile accounts. Fleet (view) is read-only — you see plates and status but register cars through Logistics. Accidents and Personal Fuel let you review incidents and personal-trip fuel charges. Use the scope bar when you manage more than one project.',
        },
        {
          type: 'h3',
          text: 'System Admin — platform menus',
        },
        {
          type: 'p',
          text: 'Trips shows movement across the system. Projects & Masters creates sites and links master users. Personal Fuel and Fleet Policies are platform-wide settings. All Workers creates or edits every account type. Audit Logs helps trace security events when something went wrong. Admin does not replace daily dispatch — Movement Center still assigns each trip.',
        },
      ],
    },

    // ─── PART THREE: MOBILE ─────────────────────────────────────────
    {
      title: 'Part 3 — Staff mobile app',
      blocks: [
        {
          type: 'part',
          text: 'PART THREE · STAFF MOBILE APP',
        },
        {
          type: 'p',
          text: 'Staff use only the mobile app, not the web login page. After sign-in, four tabs appear at the bottom: Request, Active Trip, History, and Profile.',
        },
        {
          type: 'p',
          text: 'Request is where you book travel. The map fills the screen; the white panel at the bottom is the form. Under START POINT pick My location if GPS is good, On map to tap the map, or Manual to type an address. Do the same for destination. Submit when both places are correct. If accuracy is low, walk near a window or use On map instead of GPS.',
        },
        {
          type: 'p',
          text: 'Active Trip appears after Movement Center assigns you a driver or taxi. Open it when you are ready to travel. You may see driver name, vehicle plate, or taxi details. History stores finished trips. Profile holds password change, photo, and sign out.',
        },
      ],
    },
    {
      title: 'Part 3 (continued) — Driver mobile app',
      blocks: [
        {
          type: 'part',
          text: 'PART THREE · DRIVER MOBILE APP',
        },
        {
          type: 'p',
          text: 'Drivers sign in on the phone and keep GPS enabled. Tabs are Active, Trips, Fuel, Stats, and Profile.',
        },
        {
          type: 'p',
          text: 'When Movement Center assigns you, the job appears under Trips. Accept it, then work from Active while driving to pickup and then to destination. Complete the trip in the app when the passenger arrives so the portal shows Completed. Fuel is for logging refills if your company requires it. Stats shows your trip counts. Profile shows account and vehicle information.',
        },
        {
          type: 'p',
          text: 'If dispatch cannot see you on the map, open the app, confirm location permission, and stay signed in during the trip. A gray or stale car icon on the web map usually means GPS was off or the phone lost signal.',
        },
      ],
    },

    // ─── PART FOUR: HELP ─────────────────────────────────────────
    {
      title: 'Part 4 — Who to ask for help',
      blocks: [
        {
          type: 'part',
          text: 'PART FOUR · HELP & CONTACTS',
        },
        {
          type: 'p',
          text: 'Login or password problems: contact the System Admin or HR who created your account. Use Forgot password? on the web or ask admin to reset you.',
        },
        {
          type: 'p',
          text: 'No car available or urgent ride: contact Movement Center dispatch. They assign fleet or taxis.',
        },
        {
          type: 'p',
          text: 'Wrong vehicle information, new driver, or car not on the map: contact Logistics Coordinator. They register and fix fleet data.',
        },
        {
          type: 'p',
          text: 'Staff access to the project or new staff accounts: Country Director or System Admin.',
        },
        {
          type: 'p',
          text: 'This guide describes TMLogistx Fleet & Movement. Keep a copy for training new staff, drivers, dispatchers, and coordinators. When your organization changes process, update the Word document from scripts/user-guide-content.js and rebuild the file.',
        },
      ],
    },
  ],
};
