define(function (require) {
	var $ = require("jquery"),
		_ = require("lodash"),
		monster = require("monster");


	var app = {

		// Defines API requests not included in the SDK
		requests: {},
		subscribe: {
			'voip.switchboardLite.render': 'switchboardLiteRender'
		},

		//switchboardRender: function(container) {
		switchboardLiteRender: function(args) {
			
			monster.ui.toast({type: 'info', message: 'Initializing the panel, fetching the data'});

			var self = this,
				args = args || {},
				parent = args.parent || $('.right-content'),
				callback = args.callback;
				
				//container = container.container || $('#monster_content');

				//new patch for userdashboard container
				//container = container.container || $('.right-content');
				
				/*
				$container = _.isEmpty(container)
					? $("#monster_content")
					: container,
				$layout = $(
					self.getTemplate({
						name: "layout",
					})
				);
				*/
			
			// Get the initial dynamic data we need before displaying the app
			//self.listDevices(function(data) {
			self.getFullDevices(function(data) {
				//console.log(data);
				// Load the data in a Handlebars template
				var switchboardTemplate = $(self.getTemplate({
					name: 'layout',
					submodule: 'switchboardLite',
					data: {
						devices: data
					}
				}));


				//If masquerading, disconnect previous websocket connections before re-connecting
				if (monster.util.isMasquerading()) {
					//monster.sub('switchboard.ws_cancel_previous', self.unsubscribeAllWS) //meh...doesn't work
					//self.unsubscribeAllWS(monster.apps.auth.accountId); //unsubscribe from parent masquerading acct -- meh, connection is already changed at this point
				};

				// Bind UI and Socket events
				self.bindUIEvents(switchboardTemplate);
				self.bindSocketsEvents(switchboardTemplate, data);

				// Once everything has been attached to the template, we can add it to our main container
				//(container)
				(parent)
					.empty()
					.append(switchboardTemplate);
				self.setCurrentCallStatus(switchboardTemplate);

				// add callback (patch for VoIP)
				callback && callback();

				monster.ui.toast({type: 'success', message: 'Successfuly sync the panel'});
			});
			/*
			self.bindEvents({
				template: $layout,
			});
			$container.empty().append($layout); //draw the main part of the page in views/layout.html

			*/
		},

		// Binding Events
		bindUIEvents: function(template) {
			var self = this;

			template.find("[data-toggle='toggle']").click(function() {
				var selector = $(this).data('target');
				template.find(selector).toggleClass('smashed-horizontally');
			});

			template.find('#clearEvents').on('click', function() {
				template.find('.table tbody tr:not(.no-events)').remove();
			});

			template.find('#disconnectWS').on('click', function() {
				self.unsubscribeAllWS(self.accountId);
			});

			/* ======= START OLD LOGIC ======== */
			template.find('.device-item').on('click', function() {
			/* ======= END OLD LOGIC ======== */

			/*
			========= START NEW LOGIC ==========
			20-07-2022 : Penambahan fungsionalitas untuk menelpon ekstensi yang teregister dengan API Quickcall
			*/
			/*
			template.find('.device').on('click', function() {
				let device = $(this).data('id');
				console.log("Device ID yang anda pilih adalah :" + device);
				// GET detail device dari deviceID yang didapatkan diatas
				self.getDevice(device, function(details) {
					//console.log(details);
					// Filter apakah object device yang sudah di GET memiliki owner_id
					let owner = details.owner_id;
					console.log("Owner ID dari device yang anda pilih adalah :" + owner);
						// Check, apabila tidak memiliki owner_id maka tampilkan alert dan proses tidak dapat dilanjutkan
						if (owner == undefined){
							monster.ui.alert("Device " + details.name + " has no extension number assigned. You can't place a call !")
						}
						// Check, apabila memiliki owner_id maka GET dengan API user
						else {
							self.getUser(owner, function(user) {
								//console.log(user);
								// Filter nomor ekstensi yang didapatkan dari API user
								let extension_number = user.caller_id.internal.number;
								console.log("Nomor yang anda cari adalah : " + extension_number);
								// Prompt pengguna, apakah yakin akan melakukan panggilan
								monster.ui.confirm("Do you want to call " + user.first_name + " "+ user.last_name + " ?", function() {
									// Inisiate Quickcall API ke nomor yang berhasil didapatkan
									self.UserQuickcall(extension_number);
								});
							});
						}
				});
				*/
				/*
				========= END NEW LOGIC ==========
				*/		
			
				var isInactive = !$(this).hasClass('active');
				template.find('.device-item').removeClass('active');

				template.find('table tbody tr').removeClass('inactive');

				if (isInactive) {
					var	id = $(this).data('id');

					if (id !== '') {
						$(this).addClass('active');
						template.find('table tbody tr:not([data-deviceid="' + id + '"])').addClass('inactive');
					}
				}
			});
		},

		callStates: {
			"CHANNEL_CREATE": "Ringing...",
			"CHANNEL_ANSWER": "In Call",
			"CHANNEL_DESTROY": "Idle",
			"CHANNEL_HOLD": "Hold",
			"CHANNEL_UNHOLD": "In Call",
			"PARK_PARKED": "Parked",
			"PARK_RETRIEVED": "Retrieved",
			"PARK_ABANDONED": "Abandoned"
		},

		indicatorIcons: {
			standby_icon: 'fa-circle',
			inbound_icon: 'fa-mail-reply',
			outbound_icon: 'fa-mail-forward',
			//inbound_icon: 'fa-arrow-down',
			//outbound_icon: 'fa-arrow-up'
		},

		bindSocketsEvents: function(template) {
			var self = this;

			var	addEvent = function(data) {
				var ev = self.formatEvent(data),
					eventTemplate = $(self.getTemplate({
						name: 'event',
						submodule: 'switchboardLite',
						data: ev
					}));
				if (ev.extra.hasOwnProperty('deviceId')) {
					monster.ui.highlight(template.find('.device-item[data-id="' + ev.extra.deviceId + '"]'));
				}
				template.find('.no-events').css('display', 'none');
				template.find('.list-events tbody').prepend(eventTemplate);
			};

			/*
			var flashing = setInterval(function (id) {
				template.find('.flashing').fadeOut(200);
				template.find('.flashing').fadeIn(200);
			}, 100)
			*/

			var onCalling = function(event) {
				var ev = self.formatEvent(event);
				if (ev.extra.deviceId) {
					var el = template.find('#'+ev.extra.deviceId);
					self.updateDeviceCalling(el, event);
				}
			};

			var onCall = function(event) {
				var ev = self.formatEvent(event);
				if (ev.extra.deviceId) {
					var el = template.find('#'+ev.extra.deviceId);
					//console.log(el);
					self.updateDeviceOnCall(el, event);
				}
			};

			var onHangup = function(event) {
				var ev = self.formatEvent(event);
				if (ev.extra.deviceId) {
					var el = template.find('#'+ev.extra.deviceId);
					self.updateDeviceOffCall(el, event);
				}
			};

			var onHold = function(event) {
				var ev = self.formatEvent(event);
				if (ev.extra.deviceId) {
					var el = template.find('#'+ev.extra.deviceId);
					self.updateDeviceHold_on(el, event);
				}
			};

			var onResume = function(event) {
				var ev = self.formatEvent(event);
				if (ev.extra.deviceId) {
					var el = template.find('#'+ev.extra.deviceId);
					self.updateDeviceHold_off(el, event);
				}
			};

			console.log('Subscribing to Websockets...');
			self.subscribeWebSocket({
				binding: 'call.CHANNEL_CREATE.*',
				requiredElement: template,
				callback: function(event) {
					onCalling(event);
					addEvent(event);
				}
			});
			self.subscribeWebSocket({
				binding: 'call.CHANNEL_ANSWER.*',
				requiredElement: template,
				callback: function(event) {
					onCall(event);
					addEvent(event);
				},
				error: (err) => { console.log("Error in subscribe!"); console.log(err); }
			});
			self.subscribeWebSocket({
				binding: 'call.CHANNEL_DESTROY.*',
				requiredElement: template,
				callback: function(event) {
					onHangup(event);
					addEvent(event);
				},
				error: (err) => { console.log("Error in subscribe!"); console.log(err); }
			});
			self.subscribeWebSocket({
				binding: 'call.CHANNEL_HOLD.*',
				requiredElement: template,
				callback: function(event) {
					onHold(event);
					addEvent(event);
				},
				error: (err) => { console.log("Error in subscribe!"); console.log(err); }
			});
			self.subscribeWebSocket({
				binding: 'call.CHANNEL_UNHOLD.*',
				requiredElement: template,
				callback: function(event) {
					onResume(event);
					addEvent(event);
				},
				error: (err) => { console.log("Error in subscribe!"); console.log(err); }
			});

			//monster.pub('switchboard.ws_cancel_previous', self.accountId);

		}, //bindSocketsEvents

		bindings: [
			'call.CHANNEL_CREATE.*',
			'call.CHANNEL_ANSWER.*',
			'call.CHANNEL_DESTROY.*',
			'call.CHANNEL_HOLD.*',
			'call.CHANNEL_UNHOLD.*'
		],

		unsubscribeAllWS: function(account_id) {
			var self = this;
			console.log('Received unsubscribe WS request for account ID: '+account_id);
			self.unsubscribeWS(account_id, self.bindings);
		},

		unsubscribeWS: function(account_id, bindings) {
			var self = this;
				bindings.forEach( (b) => {
					self.unsubscribeWebSocket({
						accountId: account_id,
						binding: b
					});
				});
		},

		padTime: function(val) {
			var valString = val + "";
			if (valString.length < 2) {
				return "0" + valString;
			} else {
				return valString;
			}
		},

		updateDeviceCalling: function(el, ev) {
			var self = this;
			//patch
			monster.ui.toast({type: 'info', message: 'CALLING - '+ ev.caller_id_name + ' to '+ ev.to.match(/.*?(?=@)/i)[0]});
			//end
			el.css('background-color', '#ffeff0');
			el.find('.ringer').css('background-color', 'red');
			el.find('i.indicator_icon').show();
			el.find('i.indicator_icon').css('color', 'royalblue');
			el.find('.ringer').addClass('ringing');
			el.find('div.dev_status').html(self.callStates[ev.event_name]);
			el.find('span.remote_status').html('Calling: ');
			el.find('span.remote_name').html(ev.extra.remote_name);
			el.find('span.remote_number').html(ev.extra.remote_number);
			el.find('i.call_direction').removeClass('fa-circle');
			if (ev.call_direction == 'outbound') {
				el.find('i.call_direction').addClass(self.indicatorIcons.inbound_icon);
			} else {
				el.find('i.call_direction').addClass(self.indicatorIcons.outbound_icon);
			}
		},

		updateDeviceOnCall: function(el, ev) {
			var self = this;
			// patch
			console.log(ev);

			// toast here
			monster.ui.toast({type: 'success', message: 'ANSWERED - '+ ev.caller_id_name + ' to '+ ev.to.match(/.*?(?=@)/i)[0]});

			el.css('background-color', '#f5a398');
			el.css('font-size', 'small');
			//el.css('color', 'red');
			// end
			el.find('.ringer').css('background-color', 'orange');
			el.find('.ringer').removeClass('ringing');
			el.find('i.indicator_icon').show();
			el.find('i.indicator_icon').addClass('rotation');
			el.find('i.indicator_icon').css('color', 'red');
			el.find('.call_indicator').addClass('oncall');
			el.find('.call_indicator').css('background-color', 'red');
			el.find('.dev_status').html(self.callStates[ev.event_name]);
			el.find('.remote_status').html(ev.destination);
			let callTime = 0;
			if (ev.elapsed_s) { //this is an existing channel, so we set calltime to match
				callTime = ev.elapsed_s;
			}
			el.find('.call_timer_minutes').html('00');
			el.find('.call_timer_seconds').html('00');
			el.find('.call_timer').attr('data-timer',
				setInterval(function() {
					callTime = callTime + 1;
					el.find('.call_timer_seconds').html(self.padTime(callTime % 60));
					el.find('.call_timer_minutes').html(self.padTime(parseInt(callTime / 60)));
				}, 1000));
			el.find('.call_timer').show();
		},

		updateDeviceOffCall: function(el, ev) {
			var self = this;
			clearInterval(el.find('.flasher').attr('data-flasher'));
			clearInterval(el.find('.device-call_indicator').attr('data-flasher'));
			//patch
			monster.ui.toast({type: 'error', message: 'HANGUP - '+ ev.caller_id_name + ' to '+ ev.to.match(/.*?(?=@)/i)[0]});
			//end
			//el.css('background-color', 'white');
			el.css('background-color', '#eee');
			el.find('i.indicator_icon').removeClass('rotation');
			el.find('i.indicator_icon').css('color', '#333');
			el.find('.call_indicator').css('background-color', 'yellow');
			el.find('.call_indicator').removeClass('oncall');
			el.find('.ringer').css('background-color', '#00ef33'); //green
			el.find('.ringer').removeClass('ringing');
			el.find('.dev_status').html(self.callStates[ev.event_name]); // status Idle
			el.find('i.call_direction').removeClass(self.indicatorIcons.outbound_icon);
			el.find('i.call_direction').removeClass(self.indicatorIcons.inbound_icon);
			el.find('i.call_direction').addClass(self.indicatorIcons.standby_icon);
			el.find('div.to').html('');
			el.find('div.from').html('');
			el.find('.remote_status').html('');
			el.find('.remote_name').html('');
			el.find('.remote_number').html('');
			clearInterval(el.find('.call_timer').attr('data-timer'));
			el.find('.call_timer').hide();
		},

		updateDeviceHold_on: function(el, ev) {
			var self = this;
			el.css('background-color', 'grey');
			el.addClass('on_hold');
			el.find('i.indicator_icon').removeClass('rotation');
			el.find('.call_indicator').css('background-color', 'black');
			el.find('.dev_status').html(self.callStates[ev.event_name]+'<br />');
			el.find('.remote_status').html('On Hold: ');
		},

		updateDeviceHold_off: function(el, ev) {
			var self = this;
			el.css('background-color', '#ededed');
			el.removeClass('on_hold');
			el.find('i.indicator_icon').addClass('rotation');
			el.find('.call_indicator').css('background-color', 'red');
			el.find('.dev_status').html(self.callStates[ev.event_name]+'<br />');
			el.find('.remote_status').html('Talking: ');
		},

		// Formatting data
		formatEvent: function(data) {
			var self = this;
			var	ev = data;
			//console.log(data)
			if (!ev.event_name) { //channels don't have event_name, so we try to create it
				if (!ev.answered) {
					ev.event_name = 'CHANNEL_CREATE';
				}
				if (ev.is_onhold) {
					ev.event_name = 'CHANNEL_HOLD';
				} else {
					ev.event_name = 'CHANNEL_ANSWER';
				}
				if (ev.parked_call) {
					ev.event_name = 'PARK_PARKED';
				}
			}
			ev.extra = {};
			//ev.extra.friendlyEvent = self.i18n.active().switchboard.events[data.event_name];
			ev.extra.friendlyEvent = self.i18n.active().switchboard.events[data.event_name];
			ev.extra.classEvent = data.event_name === 'CHANNEL_CREATE' ? 'error' : (data.event_name === 'CHANNEL_ANSWER' ? 'warning' : 'success');
			if ('custom_channel_vars' in data && 'authorizing_type' in data.custom_channel_vars && data.custom_channel_vars.authorizing_type === 'device') {
				ev.extra.deviceId = data.custom_channel_vars.authorizing_id;
			} else {
				if ('authorizing_type' in ev && ev.authorizing_type === 'device') {
					ev.extra.deviceId = ev.authorizing_id;
				}
			}
			if (ev.hasOwnProperty('to')) {
				ev.extra.to = data.to.substr(0, data.to.indexOf('@'));
			} else if (ev.destination) {
				ev.extra.to = ev.destination;
			}
			if (!ev.caller_id_name) {
				ev.caller_id_name = "";
			}
			if (!ev.callee_id_name) {
				ev.callee_id_name = "";
			}
			if (!ev.callee_id_number && ev.destination) {
				ev.callee_id_number = ev.destination;
			}
			//set friendly remote end
			if (ev.call_direction == 'outbound') { //incoming call is "outbound" from Kazoo
				ev.extra.remote = ev.caller_id_name+' '+ev.caller_id_number;
				ev.extra.remote_name = ev.caller_id_name;
				ev.extra.remote_number = ev.caller_id_number;
			} else { //outbound call
				ev.extra.remote = ev.callee_id_name+' '+ev.extra.to;
				ev.extra.remote_name = ev.callee_id_name;
				ev.extra.remote_number = ev.extra.to;
			}

			//console.log(ev);
			return ev;
		},

		/*
		setCurrentCallStatus: function(template) {
			var self = this;
			self.getChannels( (channels) => {
				console.log(channels);
				channels.forEach( (chan) => {
					let channel = self.formatEvent(chan);
					console.log(channel);
					if (channel.extra.deviceId) {
						var el = template.find('#'+channel.extra.deviceId);
						if (!channel.answered) { //ringing
							self.updateDeviceCalling(el, channel);
						} else { //call in progress
							self.updateDeviceOnCall(el, channel);
							if (channel.is_onhold) { //call in progress on hold
								self.updateDeviceHold_on(el, channel);
							}
						}
					}
				});
			});
		},
		*/

		setCurrentCallStatus: function(template) {
			var self = this;
			self.getChannels( (channels) => {
				// console.log(channels);
				channels.forEach( (chan) => {
					let channel = self.formatEvent(chan);
					console.log(channel);
					if (channel.extra.deviceId) {
						var el = template.find('#'+channel.extra.deviceId);
						console.log(el);
						if (!channel.answered) { //ringing
							self.updateDeviceCalling(el, channel);
						} else { //call in progress
							self.updateDeviceOnCall(el, channel);
							if (channel.is_onhold) { //call in progress on hold
								self.updateDeviceHold_on(el, channel);
							}
						}
					}
				});
			});
		},

		getFullDevices: function(callback) {
			var self = this;
			
			// monster.ui.toast({type: 'info', message: 'Fetching the device and user'});
			
			self.listDevices(function(alldevices) {
				self.listRegisteredDevices(alldevices, function(registered_devices) {
					self.addOwnerToDevices(registered_devices, function(devices_with_owners) {
						self.addDetailToDevices(devices_with_owners, function(devices_with_details) {
							self.addHotdeskUsersToDevices(devices_with_details, function(devices) {
								self.addExtensionsToDevices(devices, function(devices_full) {
									// console.log(devices_full.length);
									callback(devices_full);
								});
							});
						});
					});
				});
			});
		},

		getChannels: function(callback) {
			var self = this;
			self.callApi({
				resource: 'channel.list',
				data: {
					accountId: self.accountId,
					filters: {
						paginate: false
					}
				},
				success: function(channels) {
					callback(channels.data);
				},
				error: function(err) {
					console.log("Error getting account channels:");
					console.log(err);
					callback([]);
				}
			});
		},

		addOwnerToDevices: function(devices, callback) {
			var self = this;
			let outputDevices =	[];
			let done = new Promise((resolve, reject) => {
				if (devices.length == 0) resolve();
				devices.forEach(function(device) {
					console.log(device.owner_id);
					// ======= NEW LOGIC ================
					// 2022-07-31 : set kondisi ketika device tanpa user register agar tidak generate error
					if (device.owner_id == undefined){
						device.user = {
							presence_id: "-",
							first_name: "-"
						};
						outputDevices.push(device);
						if (outputDevices.length == devices.length) resolve();
					}
					else {
						self.getUser(device.owner_id, function(user) {
							device.user = user;
							console.log(device.user);
							outputDevices.push(device);
							if (outputDevices.length == devices.length) resolve();
						});
					}
					// ========== END NEW LOGIC ==========
					
					
					/* OLD ORIGIN LOGIC
					self.getUser(device.owner_id, function(user) {
						device.user = user;
						outputDevices.push(device);
						if (outputDevices.length == devices.length) resolve();
					});
					*/		
				});
			});
			done.then(() => {
				callback(outputDevices);
			});
		},

		addDetailToDevices: function(devices, callback) {
			var self = this;
			let outputDevices = [];
			let done = new Promise((resolve, reject) => {
				if (devices.length == 0) resolve();
				devices.forEach(function(device) {
						self.getDevice(device.id, function(details) {
						device.detail = details;
						outputDevices.push(device);
						if (outputDevices.length == devices.length) resolve();
					});		
				});
			});
			done.then(() => {
				callback(outputDevices);
			});
		},

		addHotdeskUsersToDevices: function(devices, callback) {
			var self = this;
			let outputDevices = [];
			let done = new Promise((resolve, reject) => {
				if (devices.length == 0) resolve();
				//console.log(devices.length);
				devices.forEach(function(device) {
					self.addHotdeskUsersToDevice(device, function(device_w_hdu) {
						//console.log(device.id);
						outputDevices.push(device_w_hdu);
						if (outputDevices.length == devices.length) resolve();
					});
				});
			});
			done.then(() => {
				callback(outputDevices);
			});
		},

		addHotdeskUsersToDevice: function(device, callback) {
			var self = this;
			let hotdesk_users = [];
			//device.hotdesk_users = [];
			device.hotdesked = false;
			device.current_extension_status = 'ext_active';
			let done = new Promise((resolve, reject) => {
				if (device.detail) {
					if (device.detail.hotdesk) {
						if (device.detail.hotdesk.users) {
							hd_users = Object.keys(device.detail.hotdesk.users);
							//console.log("hd_users length "+hd_users.length+":");
							//console.log(hd_users);
							var targetLength = hd_users.length;
							if (hd_users.length === 0) {
								resolve();
							}
								hd_users.forEach(function(userid, idx) {
									device.hotdesked = true;
									device.current_extension_status = 'ext_override';
									//console.log("Dev ID: "+device.id+" has hotdesk user: "+userid);
									self.getUser(userid, function(user) {
										//device.hotdesk_users.push(user);
										hotdesk_users.push(user);
										//console.log("Added hd user "+userid+" "+(idx+1)+" of "+hd_users.length+" to dev ID: "+device.id);
										//if (device.hotdesk_users.length == hd_users.length ) resolve();
										if (hotdesk_users.length === targetLength ) resolve();
									});
								});
						} else resolve();
					} else resolve();
				} else resolve();
			});
			done.then(() => {
				device.hotdesk_users = hotdesk_users;
				callback(device);
			});
		},

		addExtensionsToDevices: function(devices, callback) {
			var self = this;
			let outputDevices = [];
			let done = new Promise((resolve, reject) => {
				if (devices.length == 0) resolve();
				devices.forEach(function(device) {
					if (device.user) {
						if (device.user.presence_id) {
							device.current_extension = device.user.presence_id;
						}
						if (device.user.caller_id) {
							if (device.user.caller_id.internal) {
								if (device.user.caller_id.internal.number) {
									device.current_extension = device.user.caller_id.internal.number;
								}
							}
						}
					}
					if (device.hotdesked) {
						device.hotdesk_extensions = [];
						device.hotdesk_users.forEach( (user) => {
							let ext;
							if (user.presence_id) {
								ext = user.presence_id;
							}
							if (user.caller_id) {
								if (user.caller_id.internal) {
									if (user.caller_id.internal.number) {
										ext = user.caller_id.internal.number
									}
								}
							}
							device.hotdesk_extensions.push(ext);
						});
						/*
						device.hotdesk_extensions = device.hotdesk_users.map(function(user) {
							let ext;
							if (user.presence_id) {
								ext = user.presence_id;
							}
							if (user.caller_id) {
								if (user.caller_id.internal) {
									if (user.caller_id.internal.number) {
										ext = user.caller_id.internal.number
									}
								}
							}
							return ext;
						});
						*/
					}
					outputDevices.push(device);
					if (outputDevices.length == devices.length) resolve();
				});
			});
			done.then(() => {
				callback(outputDevices);
			});
		},

		/////////////////// FUNCTION API TO BACKED ///////////////////////

		listDevices: function(callback) {
			var self = this;
			self.callApi({
				resource: 'device.list',
				data: {
					accountId: self.accountId,
					filters: {
						paginate: false
					}
				},
				success: function(devices) {
					//console.log(devices.data);
					callback(devices.data);
				},
				error: function(err) {
					console.log("Error in listDevices:");
					console.log(err);
					callback([]);
				}
			});
		},

		// Quickcall ke Bind Extension
		// start
		UserQuickcall: function (dialNumber) {
			var self = this;

			self.callApi({
				resource: "user.quickcall",
				data: {
					accountId: self.accountId,
					userId: monster.apps.auth.currentUser.id,
					number: dialNumber,
				},
				success: function (data) {
					//console.log(
					//	"Success creating quickcall! : " + JSON.stringify(data)
					//);
					// monster.ui.alert("Success creating quickcall! : "+data);
					//callback(data.data);
				},
				error: function (parsedError) {
					monster.ui.alert(
						"FAILED to create call:" +
							number +
							" for " +
							userID +
							": " +
							parsedError
					);
					//callback([]);
				},
			});
		},
		// end

		listRegisteredDevices: function(devices, callback) {
			var self = this;
			let registeredDevices = [];
			let done = new Promise((resolve, reject) => {
				if (devices.length == 0) resolve();
				self.listDevicesStatus(function(rDevices) {	
					if (rDevices.length == 0) resolve();
					devices.forEach( (device) => {
						rDevices.forEach( (rdevice) => {
							if (device.id == rdevice.device_id && rdevice.registered) {
								registeredDevices.push(device);
								if (registeredDevices.length == rDevices.length) resolve();
							}
						});
					});
					/*
					var registeredDevices = devices.filter( (device) => {
						var isMatch = false;
						rDevices.forEach( (rdevice) => {
							if (device.id == rdevice.device_id && rdevice.registered) {
								isMatch = true;
							}
						});
						return isMatch;
					});
					//callback(registeredDevices);
					*/
				});
			});
			done.then(() => {
				callback(registeredDevices);
			});
		},

		listDevicesStatus: function(callback) {
			var self = this;
			self.callApi({
				resource: 'device.getStatus',
				data: {
					accountId: self.accountId,
					filters: {
						paginate: false
					}
				},
				success: function(devices) {
					//console.log(devices.data);
					//only return registered devices
					callback(devices.data);
				},
				error: function(err) {
					console.log("Error in listDevicesStatus:");
					console.log(err);
					callback([]);
				}
			});
		},

		getDevice: function(d_id, callback) {
			var self = this;
			self.callApi({
				resource: 'device.get',
				data: {
					deviceId: d_id,
					accountId: self.accountId,
					filters: {
						paginate: false
					}
				},
				success: function(device) {
					//console.log(user.data);
					callback(device.data);
				},
				error: function(err) {
					console.log("Error in getDevice:");
					console.log(err);
					callback({});
				}
			});
		},

		listUsers: function(callback) {
			var self = this;
			self.callApi({
				resource: 'user.list',
				data: {
					accountId: self.accountId,
					filters: {
						paginate: false
					}
				},
				success: function(users) {
					callback(users.data);
				},
				error: function(err) {
					console.log("Error in listUsers:");
					console.log(err);
					callback([]);
				}
			});
		},

		getUser: function(u_id, callback) {
			var self = this;
			self.callApi({
				resource: 'user.get',
				data: {
					userId: u_id,
					accountId: self.accountId,
					filters: {
						paginate: false
					}
				},
				success: function(user) {
					//console.log(user.data);
					callback(user.data);
				}//,
				//error: function(err) {
				//	console.log("Error in getUser:");
				//	console.log(err);
				//	callback({});
				//}
			});
		}


		////////////////////////////////////////////////////////
	};

	return app;
});
