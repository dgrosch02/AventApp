import moment from "moment";

export function calculateEventStatus(startDateTime, endDateTime) {
  let currentDate = moment.utc().format();
  let status;
  if (endDateTime < currentDate) {
    return "CLOSED";
  } else if (currentDate > startDateTime && currentDate < endDateTime) {
    return "ACTIVE";
  } else {
    let duration = moment.duration(
      moment(startDateTime).diff(moment(currentDate))
    );
    let hours = duration.asHours();

    if (hours <= 1 && hours > 0) {
      return "SOON";
    }
  }
  return "UPCOMING";
}

export function calculateNextDate(day_of_week_id) {
  const today = moment().isoWeekday();

  // if we haven't yet passed the day of the week that I need:
  if (today <= day_of_week_id) {
    // then just give me this week's instance of that day
    return moment().isoWeekday(day_of_week_id);
  } else {
    // otherwise, give me *next week's* instance of that same day
    return moment().add(1, "weeks").isoWeekday(day_of_week_id);
  }
}

export function reformatAndAddDays(originalDate, daysToAdd) {
  const inputDate = new Date(originalDate);
  inputDate.setDate(inputDate.getDate() + daysToAdd);

  // Format the result to your desired format
  const formattedDate = inputDate.toISOString()//.split('T')[0]; // YYYY-MM-DD

  return formattedDate;
};

export function convertUTCToLocalTime(dateString) {
  let date = new Date(dateString);
  const milliseconds = Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    date.getSeconds()
  );
  const localTime = new Date(milliseconds);
  return localTime;
}

export function getTime(time) {
  time = time.split(":");
  let finalTime = "";
  if (time != undefined && time != "") {
    let hours = time[0];
    let minutes = time[1];
    let timeType = "AM";
    if (hours >= 12) {
      timeType = "PM";
    } else {
      timeType = "AM";
    }
    if (hours > 12) {
      hours = hours - 12;
    }
    if (hours == 0) {
      hours = 12;
    }
    finalTime = "" + hours + ":" + minutes + " " + timeType;
  }
  return `${finalTime}`;
}

export function getRecurrenceString(recurringDays) {
  let days = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];

  let currentDay = recurringDays[0];
  let string = days[currentDay];

  for (let day of recurringDays) {
    if (day == currentDay) {
      continue;
    }

    if (day == parseInt(currentDay) + 1) {
      //Within period, continue
      currentDay = day;
    } else {
      string += ", ";
      string += days[day];
      currentDay = day;
    }

    if (
      (recurringDays.indexOf(currentDay) == recurringDays.length - 1 ||
        !recurringDays.includes(currentDay + 1)) &&
      !string.includes(days[currentDay])
    ) {
      //End of list
      string += " - ";
      string += days[currentDay];
    }
  }

  return string;
}
