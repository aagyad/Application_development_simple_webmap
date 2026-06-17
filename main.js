
let initialZoomLevel = 10;
let initialCenter = [1588911.734653, 6026906.806230];

// Map Setup
let mapObjectInput = {
    layers: [
        new ol.layer.Tile({
            source: new ol.source.OSM()
        })
    ],
    target: 'map',
    view: new ol.View({
        center: initialCenter,
        zoom: initialZoomLevel
    })
};

var map = new ol.Map(mapObjectInput);

// Vector layer for measurement drawings
var drawSource = new ol.source.Vector();
var drawLayer = new ol.layer.Vector({
    source: drawSource,
    style: new ol.style.Style({
        image: new ol.style.Circle({
            radius: 5,
            fill: new ol.style.Fill({color: 'red'}),
            stroke: new ol.style.Stroke({color: 'white', width: 2})
        }),
        stroke: new ol.style.Stroke({
            color: 'red',
            width: 2
        })
    })
});
map.addLayer(drawLayer);

// State variables for interactions
var measuring = false;
var moveKey = null;
var clickKey = null;
var measurePoints = [];

// --- View Controls ---
document.getElementById('zoom-out').onclick = function() {
    var view = map.getView();
    view.setZoom(view.getZoom() - 1);
};

document.getElementById('zoom-in').onclick = function() {
    var view = map.getView();
    view.setZoom(view.getZoom() + 1);
};

document.getElementById('reset').onclick = function() {
    var view = map.getView();
    view.animate({zoom: initialZoomLevel}, {center: initialCenter});
};

document.getElementById('left').onclick = function() {
    var view = map.getView();
    var currentCenter = view.getCenter();
    view.animate({center: [currentCenter[0] - 100000, currentCenter[1]]});
};

document.getElementById('right').onclick = function() {
    var view = map.getView();
    var currentCenter = view.getCenter();
    view.animate({center: [currentCenter[0] + 100000, currentCenter[1]]});
};

document.getElementById('up').onclick = function() {
    var view = map.getView();
    var currentCenter = view.getCenter();
    view.animate({center: [currentCenter[0], currentCenter[1] + 100000]});
};

document.getElementById('down').onclick = function() {
    var view = map.getView();
    var currentCenter = view.getCenter();
    view.animate({center: [currentCenter[0], currentCenter[1] - 100000]});
};

// --- Task 1: Distance Measurement Functionality ---
document.getElementById('measure-distance').onclick = function() {
    if (moveKey) ol.Observable.unByKey(moveKey);
    if (clickKey) ol.Observable.unByKey(clickKey);
    
    measuring = true;
    measurePoints = []; 
    drawSource.clear();
    
    document.getElementById('map').style.cursor = 'crosshair';
    document.getElementById('measure-result').innerHTML = 'Click first point on the map...';

    // Pointer move for rubber-banding line
    moveKey = map.on('pointermove', function(evt) {
        if (measurePoints.length === 0) return;
        
        drawSource.clear();
        var dot = new ol.Feature(new ol.geom.Point(measurePoints[0]));
        drawSource.addFeature(dot);
        var line = new ol.Feature(new ol.geom.LineString([measurePoints[0], evt.coordinate]));
        drawSource.addFeature(line);
    });

    // Click to place points
    clickKey = map.on('click', function(evt) {
        measurePoints.push(evt.coordinate);

        if (measurePoints.length === 1) {
            drawSource.clear();
            var dot = new ol.Feature(new ol.geom.Point(measurePoints[0]));
            drawSource.addFeature(dot);
            document.getElementById('measure-result').innerHTML = 'First point set, click second point';
        } 
        else if (measurePoints.length === 2) {
            ol.Observable.unByKey(moveKey);
            ol.Observable.unByKey(clickKey);
            moveKey = null;
            clickKey = null;

            var p1 = measurePoints[0];
            var p2 = measurePoints[1];

            drawSource.clear();
            var dot1 = new ol.Feature(new ol.geom.Point(p1));
            var dot2 = new ol.Feature(new ol.geom.Point(p2));
            var line = new ol.Feature(new ol.geom.LineString([p1, p2]));
            drawSource.addFeature(dot1);
            drawSource.addFeature(dot2);
            drawSource.addFeature(line);

            // Distance calculation
           // Convert map coordinates to longitude/latitude
var lonLat1 = ol.proj.toLonLat(p1);
var lonLat2 = ol.proj.toLonLat(p2);
console.log("Point 1:", p1);
console.log("Point 2:", p2);

// Calculate geodesic distance
var lineGeom = new ol.geom.LineString([p1, p2]);
var distMetres = lineGeom.getLength();

console.log("Distance:", distMetres);

document.getElementById('measure-result').innerHTML =
    '<strong>Distance:</strong> ' +
    distMetres.toFixed(2) + ' m (' +
    (distMetres / 1000).toFixed(3) + ' km)';
            measuring = false;
        }
    });
};

// --- Task 2: Geolocation Functionality ---
document.getElementById('current-location').onclick = function() {
    if (!navigator.geolocation) {
        alert('Geolocation is not supported by your browser.');
        return;
    }

    document.getElementById('measure-result').innerHTML = 'Locating you...';

    navigator.geolocation.getCurrentPosition(function(position) {
        var lat = position.coords.latitude;
        var lon = position.coords.longitude;
        var userCoordinates = ol.proj.fromLonLat([lon, lat]);

        map.getView().animate({
            center: userCoordinates,
            zoom: 14,
            duration: 1000
        });

        document.getElementById('measure-result').innerHTML = 'You are here!';
    }, function(error) {
        document.getElementById('measure-result').innerHTML = 'Unable to retrieve location.';
    });
};