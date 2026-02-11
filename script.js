
    const APP_PASS = "Admin123"; // Set your password here!

    function checkPass() {
      const input = document.getElementById('passInput').value;
      if (input === APP_PASS) {
        sessionStorage.setItem('isLoggedIn', 'true');
        showDashboard();
      } else {
        document.getElementById('errorMsg').style.display = 'block';
      }
    }

    function showDashboard() {
      document.getElementById('loginOverlay').style.display = 'none';
      document.getElementById('mainContent').style.display = 'block';
      loadData();
    }

    // Check login status on page load
    window.onload = function() {
      if (sessionStorage.getItem('isLoggedIn') === 'true') {
        showDashboard();
      }
    };
    
      function loadData() {
        google.script.run.withSuccessHandler(showLogs).getLiveLogs();
      }

      function showLogs(data) {
        let tableBody = document.getElementById('log-table');
        tableBody.innerHTML = "";
        data.forEach(row => {
          let date = new Date(row[0]).toLocaleDateString();
          let statusClass = row[4] === "Check-In" ? "in" : "out";
          tableBody.innerHTML += `
            <tr>
              <td>${date}</td>
              <td>${row[1]}</td>
              <td><strong>${row[3]}</strong></td>
              <td><span class="status ${statusClass}">${row[4]}</span></td>
            </tr>
          `;
        });
      }

      function filterTable() {
  let input = document.getElementById("searchInput").value.toUpperCase();
  let table = document.querySelector("table");
  let tr = table.getElementsByTagName("tr");

  // Loop through all table rows (starting from index 1 to skip header)
  for (let i = 1; i < tr.length; i++) {
    let nameColumn = tr[i].getElementsByTagName("td")[2]; // Column 3 is Name
    if (nameColumn) {
      let txtValue = nameColumn.textContent || nameColumn.innerText;
      if (txtValue.toUpperCase().indexOf(input) > -1) {
        tr[i].style.display = "";
      } else {
        tr[i].style.display = "none";
      }
    }
  }
}

      // Load data immediately on page open
      window.onload = loadData;
      // Auto-refresh every 30 seconds
      setInterval(loadData, 30000);
   