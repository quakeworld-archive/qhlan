// days left
function daysDifference(startDate, endDate) {
  const oneDay = 24 * 60 * 60 * 1000;
  return Math.ceil((endDate.getTime() - startDate.getTime()) / oneDay);
}

function daysUntilDate(targetDate) {
  return daysDifference(new Date(), targetDate);
}

const availableSeatCount = 110;
const numberOfDaysLeft = Math.max(
  0,
  daysUntilDate(new Date(2024, 0, 10)),
).toString();

Array.from(document.getElementsByClassName("AppDaysLeft")).forEach((el) => {
  el.innerText = numberOfDaysLeft;
});

Array.from(document.getElementsByClassName("AppAvailableSeatCount")).forEach(
  (el) => {
    el.innerText = availableSeatCount;
  },
);

// packages
const numberOfDaysLeftPackages = daysUntilDate(new Date(2023, 9, 31));

if (numberOfDaysLeftPackages >= 0) {
  Array.from(document.getElementsByClassName("AppPackagesNotice")).forEach(
    (el) => el.classList.remove("hidden"),
  );

  Array.from(document.getElementsByClassName("AppPackagesDaysLeft")).forEach(
    (el) => {
      el.innerText =
        0 === numberOfDaysLeftPackages
          ? "Last day"
          : `${numberOfDaysLeftPackages} days left`;
    },
  );
}

// google sheets
function createFlagImage(countryValue) {
  const cc = countryValue.slice(-3, countryValue.length - 1).toLowerCase();
  const el = document.createElement("img");
  el.src = `https://www.quakeworld.nu/images/flags/${cc}.gif`;
  el.alt = `[${cc}]`;
  el.style.display = "block";
  el.style.minWidth = `${16}px`;
  el.style.minHeight = `${11}px`;
  return el;
}

function applyGoogleSheetData(sheetId) {
  const cfg = {
    indexes: {
      timestamp: 0,
      nickname: 1,
      country: 2,
      clan: 3,
      certainty: 4,
      comment: 5,
    },
    columnOrder: [0, 2, 1, 3, 4, 5],
  };

  function makeTableSortable(tableId) {
    const getCellValue = (tr, idx) =>
      tr.children[idx].getAttribute("sortval") ||
      tr.children[idx].innerText ||
      tr.children[idx].textContent;

    const comparer = (idx, asc) => (a, b) =>
      ((v1, v2) =>
        v1 !== "" && v2 !== "" && !isNaN(v1) && !isNaN(v2)
          ? v1 - v2
          : v1.toString().localeCompare(v2))(
        getCellValue(asc ? a : b, idx),
        getCellValue(asc ? b : a, idx),
      );

    const table = document.getElementById(tableId);
    const body = table.querySelector("tbody");
    const headers = table.querySelectorAll("th");
    const rows = Array.from(body.querySelectorAll("tr"));

    headers.forEach((th) =>
      th.addEventListener("click", () => {
        rows
          .sort(
            comparer(
              Array.from(th.parentNode.children).indexOf(th),
              (this.asc = !this.asc),
            ),
          )
          .forEach((tr) => body.appendChild(tr));
      }),
    );
  }

  function getCellValue(cell) {
    try {
      return cell.v;
    } catch (e) {}

    try {
      return cell.f;
    } catch (e) {}

    return "";
  }

  try {
    const url = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:json&tq&gid=0`;
    const prefix = "/*O_o*/\ngoogle.visualization.Query.setResponse(";
    const suffix = ");";
    fetch(url)
      .then((r) => r.text())
      .then((responseText) => {
        const jsonStr = responseText.slice(
          prefix.length,
          responseText.length - suffix.length,
        );
        const sheet = JSON.parse(jsonStr);

        // add headers
        const tableHeaders = document.getElementById("AppResponseHeaders");
        cfg.columnOrder
          .map((index) => sheet.table.cols[index])
          .map((column) => column.label)
          .forEach((label) => {
            const headerEl = document.createElement("th");

            if (label === "Timestamp") {
              headerEl.innerText = "#";
            } else if (label === "Country") {
              headerEl.innerText = "C";
              headerEl.setAttribute("title", label);
            } else {
              headerEl.innerText = label;
            }
            tableHeaders.appendChild(headerEl);
          });

        // add rows
        const tableBody = document.getElementById("AppResponseRows");
        let payCount = 0;

        sheet.table.rows.forEach((row, rowIndex) => {
          const rowEl = document.createElement("tr");

          cfg.columnOrder
            .map((index) => row.c[index])
            .forEach((cell, index) => {
              const cellIndex = cfg.columnOrder[index];
              const cellEl = document.createElement("td");
              const value = getCellValue(cell);

              if (cfg.indexes.timestamp === cellIndex) {
                // change to signup number
                cellEl.innerText = String(rowIndex + 1).padStart(2, "0");
              } else if (cfg.indexes.clan === cellIndex) {
                cellEl.innerText = value;
                const sortVal = value.length > 0 ? value : "zzzz";
                cellEl.setAttribute("sortval", sortVal);
              } else if (cfg.indexes.country === cellIndex) {
                const flagEl = createFlagImage(value);
                cellEl.appendChild(flagEl);
                const countryName = document.createElement("span");
                countryName.innerText = value;
                countryName.classList.add("hidden");
                cellEl.setAttribute("title", value);
                cellEl.appendChild(countryName);
              } else if (cfg.indexes.certainty === cellIndex) {
                if (parseInt(value) > 100) {
                  cellEl.classList.add("text-green-300", "bg-green-400/20");
                  cellEl.innerText = "Paid";
                  cellEl.setAttribute("sortval", "101");
                  payCount++;
                } else {
                  if (100 === parseInt(value)) {
                    cellEl.classList.add("text-green-400");
                  }

                  cellEl.innerText = `${Math.round(value)}%`;
                  cellEl.setAttribute("sortval", value);
                }
              } else {
                cellEl.innerText = value;
              }

              rowEl.appendChild(cellEl);
            });
          tableBody.appendChild(rowEl);
        });

        // counts
        const signupCountStr = sheet.table.rows.length.toString();
        const payCountStr = payCount.toString();

        Array.from(document.getElementsByClassName("AppSignupCount")).forEach(
          (el) => {
            el.innerText = signupCountStr;
          },
        );

        Array.from(document.getElementsByClassName("AppPayCount")).forEach(
          (el) => {
            el.innerText = payCountStr;
          },
        );

        Array.from(
          document.getElementsByClassName("AppReminingSeatCount"),
        ).forEach((el) => {
          el.innerText = (availableSeatCount - payCount).toString();
        });
      })
      .then(() => {
        makeTableSortable("SignupTable");
      });
  } catch (e) {
    console.log("applyGoogleSheetData error", e);
  }
}

applyGoogleSheetData("11vpdhRZsjwXboC4XdTiR-Pklh2Jc_qLhSlWmOdcSEjw");

// video
const videoAspectRatio = 1920 / 1080; // 1.78

document.addEventListener(
  "DOMContentLoaded",
  () => {
    window.addEventListener("resize", resizeVideoIframe);
    resizeVideoIframe();
  },
  false,
);

function resizeVideoIframe() {
  const videoFrame = document.getElementById("AppVideoIframe");
  const width = videoFrame.clientWidth;
  const newHeight = Math.round(width / videoAspectRatio);
  videoFrame.style.height = `${newHeight}px`;
}

async function getOpenCollectiveTierTotalSum(tierId) {
  const query = `query {
  event(slug: "qhlan2024-d93ae8a7") {
    stats {
      balance {
        value
      }
    }
  }
}`;

  try {
    return await fetch("https://api.opencollective.com/graphql/v2", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query,
      }),
    })
      .then((res) => res.json())
      .then((res) => parseInt(res.data.event.stats.balance.value));
  } catch (e) {
    return "-";
  }
}

function applyOpenCollectiveData() {
  const tierLegacyId = 63044;

  getOpenCollectiveTierTotalSum(tierLegacyId).then((totalSum) => {
    Array.from(document.getElementsByClassName("AppPrizePoolSum")).forEach(
      (el) => {
        el.innerText = totalSum.toString();
      },
    );
  });
}

applyOpenCollectiveData();
