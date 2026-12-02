function getMonthName (month) {
    const months = [
        "January", "February", "March", "April",
        "May", "June", "July", "August",
        "September", "October", "November", "December"
    ];

    if (month <= 0 || month > 12) {
        return "Invalid Month";
    } else {
        return months[month - 1];
    }
}

module.exports = getMonthName;