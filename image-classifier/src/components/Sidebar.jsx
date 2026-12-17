function Sidebar({ activePage, onNavigate }) {
  const menuItems = [
    {
      name: "Dashboard",
      icon: "▦",
    },
    {
      name: "Image Recognition",
      icon: "▣",
    },
    {
      name: "Custom Model",
      icon: "◆",
    },
    {
      name: "Live Camera",
      icon: "◉",
    },
    {
      name: "Detection History",
      icon: "↶",
    },
    {
      name: "AI Analytics",
      icon: "▤",
    },
    {
      name: "Settings",
      icon: "⚙",
    },
  ];

  return (
    <aside className="sidebar">

      {/* Logo */}
      <div className="sidebar-logo">
        <div className="logo-icon">
          ◉
        </div>

        <strong>
          VisionAI
        </strong>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {menuItems.map((item) => (
          <button
            key={item.name}
            type="button"
            className={`nav-item ${
              activePage === item.name ? "active" : ""
            }`}
            onClick={() => onNavigate(item.name)}
          >
            <span>
              {item.icon}
            </span>

            <span>
              {item.name}
            </span>
          </button>
        ))}
      </nav>

      {/* Bottom Section */}
      <div className="sidebar-bottom">

        <div className="user-info">

          <div className="user-avatar">
            D
          </div>

          <div>
            <strong>
              VisionAI User
            </strong>

            <small>
              AI Dashboard
            </small>
          </div>

        </div>

       {/* <button
          type="button"
          className="new-analysis"
          onClick={() => onNavigate("Image Recognition")}
        >
          + New Analysis
        </button>*/}

      </div>

    </aside>
  );
}

export default Sidebar;