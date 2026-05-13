define(function(require) {
	var $ = require('jquery'),
		_ = require('lodash'),
		monster = require('monster'),
		timezone = require('monster-timezone');

	var app = {

		// Dialplan Objects
		dial_plan: {},

		requests: {},

		subscribe: {
			//'voip.vmboxes.render': 'vmboxesRender',
			//'voip.vmboxes.removeCallflowModule': 'vmboxesRemoveCallflowModule'
			'voip.dialplans.render': 'dialplansRender'
		},

		/* Users */
		/* args: parent and voicemailId */
		//vmboxesRender: function(args) {
		dialplansRender: function(args) {
			
			var self = this,
				args = args || {},
				parent = args.parent || $('.right-content'),
				//_voicemailId = args.voicemailId || '',
				_dialplanId = args.dialplanId || '',
				callback = args.callback;

			
			// Reset all saved state to Zero
			self.dial_plan = {};
			
			//self.vmboxesGetData(function(data) {
			self.dialplansGetData(function(data) {
				//var dataTemplate = self.vmboxesFormatListData(data),
				var dataTemplate = self.dialplansFormatListData(data),
					template = $(self.getTemplate({
						name: 'layout',
						data: dataTemplate,
						submodule: 'dialplans'
					})),
					templateVMBox;
				
				console.log("dialplansRender || Formatted data for layout : ", dataTemplate);


				// Data formatting - Checking if the data available
				if (dataTemplate.countDialplans === 0){
					console.info("No dialplan configured for this account");
				}
				else {
					console.info("Dialplan configured for accounts!");
					// Add extra data as ID and Pattern
					Object.keys(dataTemplate.dialplans).forEach(function(key) { 
						Object.assign(dataTemplate.dialplans[key], {"pattern": key});
						Object.assign(dataTemplate.dialplans[key], {"id": key});
					});
					// Save the data fetched from APIs
					Object.assign(self.dial_plan, dataTemplate.dialplans);
					console.log("dialplansGetData || Saved state data from APIs to SELF", self.dial_plan);
				}

				
				// load the data
				//var dialplans = JSON.parse(localStorage.getItem('FetchedAccountsDialplans'));
				var dialplans = self.dial_plan;
				delete self.dial_plan.ui_metadata;
				

				//console.log("dialplansGetData || Mapped data to variables : ", dialplans);

				//_.each(dataTemplate.dialplans, function(dialplan) {
				_.each(self.dial_plan, function(dialplan) {
					//Object.assign(dialplan,{"pattern": "iloveyou"})
					templateVMBox = $(self.getTemplate({
						name: 'row',
						//data: vmbox,
						data: dialplan,
						submodule: 'dialplans'
					}));

					template.find('.vmboxes-rows').append(templateVMBox);
				});

				//self.vmboxesBindEvents(template, parent, dataTemplate);
				self.dialplansBindEvents(template, parent, self.dial_plan);

				parent
					.empty()
					.append(template);

				//if (_voicemailId) {
				if (_dialplanId) {
					//var row = parent.find('.grid-row[data-id=' + _voicemailId + ']');
					var row = parent.find('.grid-row[data-id=' + _dialplanId + ']');

					monster.ui.highlight(row, {
						endColor: '#FCFCFC'
					});
				}

				//console.log("before pushing rows : ", dataTemplate);

				//if (dataTemplate.vmboxes.length === 0) {
				if (dataTemplate.countDialplans.length === 0) {
					//console.log("TRUE, NO DIALPLAN");
					parent.find('.no-vmboxes-row').css('display', 'block');
				} else {
					parent.find('.no-vmboxes-row').css('display', 'none');
				}

				callback && callback();
			});
		},

		//vmboxesBindEvents: function(template, parent, data) {
		dialplansBindEvents: function(template, parent, data) {
			var self = this,
				//callbackSave = function(vmbox) {
				callbackSave = function(pattern) {
					//self.vmboxesRender({ voicemailId: vmbox.id });
					self.dialplansRender({ dialplanId: pattern.id });
				};

			setTimeout(function() { template.find('.search-query').focus(); });

			template.find('.settings').on('click', function() {
				//self.vmboxesRenderEdit($(this).parents('.grid-row').data('id'), callbackSave);
				self.dialplansRenderEdit($(this).parents('.grid-row').data('id'), callbackSave);
			});

			//template.find('.add-vmbox').on('click', function() {
			template.find('.add-dialplan').on('click', function() {
				//self.vmboxesRenderEdit(undefined, callbackSave);
				self.dialplansRenderEdit(undefined, callbackSave);
				
				//monster.ui.toast({type: 'success', message: "Successfully update dialplan for accounts"});
				//self.dialplansRender();
			});

			template.find('.vmboxes-header .search-query').on('keyup', function() {
				var searchString = $(this).val().toLowerCase(),
					rows = template.find('.vmboxes-rows .grid-row:not(.title)'),
					emptySearch = template.find('.vmboxes-rows .empty-search-row');

				_.each(rows, function(row) {
					var row = $(row);

					row.data('search').toLowerCase().indexOf(searchString) < 0 ? row.hide() : row.show();
				});

				if (rows.size() > 0) {
					rows.is(':visible') ? emptySearch.hide() : emptySearch.show();
				}
			});
		},

		//vmboxesRenderEdit: function(id, callback) {
		dialplansRenderEdit: function(id, callback) {
			var self = this;

			//self.vmboxesGetEditData(id, function(data) {
			self.dialplansGetEditData(id, function(data) {
				
				console.log("dialplansGetEditData || ID dialplan :", id);
				console.log("dialplansGetEditData || data sebelum render : ", Object.values(data)[0]);
				
				//data = self.vmboxesMigrateData(data);

				//self.vmboxesRenderVmbox(data, callback);
				self.dialplansRenderDialplan(Object.values(data)[0], callback);
			});
		},

		/*
		//vmboxesMigrateData: function(data) {
		dialplanBuildpattern: function(data) {
			var self = this;

			return _.merge({}, data, _.has(data, 'notify_email_address') && {
				notify_email_addresses: data.notify_email_address
			});
		},
		*/
		

		//vmboxesRenderVmbox: function(data, callback) {
		dialplansRenderDialplan: function(data, callback) {
			
			// Build New Data Jika Dialplan baru
			if (data === undefined){
				data = {}
			}

			var self = this,
				mode = data.id ? 'edit' : 'add',
				popupTitle = mode === 'edit'
					? self.getTemplate({
						name: '!' + "Edit Dialplan",
						data: {
							//name: data.name
							name: data.pattern
						}
					})
					: "Adding a Dialplan Rules",
				//transcription = monster.util.getCapability('voicemail.transcription'),
				templateVMBox = $(self.getTemplate({
					name: 'edit',
					data: data,
					//data: _.merge(data, {
						//hasTranscribe: _.get(transcription, 'isEnabled', false),
						//transcribe: _.get(data, 'transcribe', transcription.defaultValue),
						//announcement_only: _.get(data, 'announcement_only', false),
						//include_message_on_notify: _.get(data, 'include_message_on_notify', true)
					//}),
					submodule: 'dialplans'
				})),
				popup,
				callbacks = {
					afterSave: function(vmbox) {
						popup.dialog('close').remove();

						callback && callback(vmbox);
					},
					afterDelete: function() {
						popup.dialog('close').remove();
					},
					afterCancel: function() {
						popup.dialog('close').remove();
					}
				};
			
			/*
			_.each(data.notify_email_addresses, function(recipient) {
				templateVMBox
					.find('.saved-entities')
						.append($(self.getTemplate({
							name: 'emailRow',
							data: {
								name: recipient
							},
							submodule: 'dialplans'
						})));
			});
			*/

			
			monster.pub('common.mediaSelect.render', {
				container: templateVMBox.find('.greeting-container'),
				//name: 'media.unavailable',
				//options: data.extra.mediaList,
				selectedOption: (data.media || {}).unavailable,
				label: self.i18n.active().vmboxes.popupSettings.greeting.dropdownLabel,
				callback: function(greeting) {
					monster.pub('common.mediaSelect.render', {
						container: templateVMBox.find('.temporary-greeting-container'),
						name: 'media.temporary_unavailable',
						//options: data.extra.mediaList,
						selectedOption: (data.media || {}).temporary_unavailable,
						label: self.i18n.active().vmboxes.popupSettings.greeting.temporary.label,
						callback: function(temporaryGreeting) {

							//console.log("monster.pub('common.mediaSelect.render) || Template VMBOX(dialplan) : ", data);

							//self.vmboxesEditBindEvents(templateVMBox, data, greeting, temporaryGreeting, callbacks);
							self.dialplansEditBindEvents(templateVMBox, data, greeting, temporaryGreeting, callbacks);

							popup = monster.ui.dialog(templateVMBox, {
								position: ['center', 20],
								title: popupTitle,
								width: '700'
							});
						}
					});
				}
			});
		
		},

		//vmboxesEditBindEvents: function(templateVMBox, data, greetingControl, temporaryGreetingControl, callbacks) {
		dialplansEditBindEvents: function(templateVMBox, data, greetingControl, temporaryGreetingControl, callbacks) {
			var self = this,
				vmboxForm = templateVMBox.find('#form_vmbox');

			monster.ui.validate(vmboxForm, {
				rules: {
					//'name': {
					'pattern': {
						required: true
					}
				}
			});

			//console.log("dialplansEditBindEvents || data form yang sudah kita edit : ", vmboxForm);

			monster.ui.tabs(templateVMBox);

			//timezone.populateDropdown(templateVMBox.find('#timezone'), data.timezone || 'inherit', { inherit: self.i18n.active().defaultTimezone });
			//monster.ui.chosen(templateVMBox.find('#timezone'));

			monster.ui.tooltips(templateVMBox);

			// Save
			templateVMBox.find('.actions .save').on('click', function() {
				if (monster.ui.valid(vmboxForm)) {
					//var dataToSave = self.vmboxesMergeData(data, templateVMBox, greetingControl, temporaryGreetingControl),
					var dataToSave = self.dialplansMergeData(data, templateVMBox, greetingControl, temporaryGreetingControl),
						$skipInstructionsInput = templateVMBox.find('#skip_instructions_input').val();

					if (dataToSave.announcement_only) {
						dataToSave.skip_instructions = $skipInstructionsInput === 'true' ? true : false;
					} else {
						delete dataToSave.announcement_only;
					}

					//self.vmboxesSaveVmbox(dataToSave, function(data) {
					self.dialplansSavePattern(dataToSave, function(data) {
						monster.ui.toast({type: 'success', message: 'Successfully update : '+ dataToSave.id});
						//console.log(dataToSave);
						callbacks.afterSave && callbacks.afterSave(data);
					});
				} else {
					templateVMBox.find('.tabs-selector[data-section="basic"]').click();
				}
			});

			/*
			templateVMBox.find('#announcement_only').on('click', function() {
				var $this = $(this),
					isChecked = $this.prop('checked'),
					$skipInstructions = templateVMBox.find('#skip_instructions'),
					$parentDiv = $skipInstructions.parents('label.control-input'),
					$skipInstructionsInput = templateVMBox.find('#skip_instructions_input').val(),
					isSkipInstructions = $skipInstructionsInput === 'true' ? true : false,
					isDisabled = false;

				if (isChecked) {
					isDisabled = true;
					isSkipInstructions = true;

					$parentDiv
						.addClass('disabled');
				} else {
					$parentDiv
						.removeClass('disabled');
				}

				$skipInstructions
					.prop('checked', isSkipInstructions);

				$skipInstructions
					.prop('disabled', isDisabled);
			});
			*/

			// Delete
			templateVMBox.find('#delete_vmbox').on('click', function() {
				//var voicemailId = $(this).parents('.edit-vmbox').data('id');

				var dialplanId = $(this).parents('.edit-vmbox').data('id');

				console.log("Delete Entri Dialplan :", dialplanId, self.dial_plan);

				
				monster.ui.confirm("Are you sure delete this rules ?", function() {
					
					// Delete the Object!
					delete self.dial_plan[dialplanId];

					// Clean it first
					self.callApi({
						resource: 'account.patch',
						data: {
							accountId: self.accountId,
							data: {
								dial_plan : {}
							}
						},
						success: function(data) {
							//callbackSuccess && callbackSuccess(data.data);
							//console.log(data.data);
						},
						error: function(data) {
							//callbackError && callbackError(data);
							//console.log(data.data)
						}
					});
					
					// Add delay 0.5s to avoid conflicts
					setTimeout(function () {
						// Update
						self.callApi({
							resource: 'account.patch',
							data: {
								accountId: self.accountId,
								data: {
									dial_plan : self.dial_plan
								}
							},
							success: function(data) {
								console.log(data.data.dial_plan);
							},
							error: function(data) {
								console.log(data.data)
							}
						});
						
						/*
						self.callApi({
							resource: 'account.get',
							data: {
								accountId: self.accountId,
								filters: {
									paginate: 'false'
								}
							},
							success: function(data) {
								//console.log(data.data)
							},
							error: function(data) {
								console.log(data.data)
							}
						});
						*/

						callbacks.afterDelete && callbacks.afterDelete();
						//self.dialplansRender();
						
					}, 500);

					// re render the views, after 1,5s 
					setTimeout(function () {
						monster.ui.toast({type: 'success', message: 'Successfully deleted : '+ dialplanId});
						self.dialplansRender();
					}, 1500);
	
				});

				
			});

			// Cancel
			templateVMBox.find('.actions .cancel-link').on('click', function() {
				callbacks.afterCancel && callbacks.afterCancel();
			});

			// Recipients stuff
			/*
			var addEntity = function(event) {
				event.preventDefault();

				var inputName = templateVMBox.find('#entity_name'),
					name = inputName.val(),
					templateFlag = $(self.getTemplate({
						name: 'emailRow',
						data: {
							name: name
						},
						submodule: 'dialplans'
					}));

				templateVMBox.find('.saved-entities').prepend(templateFlag);

				inputName
					.val('')
					.focus();
			};
			*/

			templateVMBox.find('.entity-wrapper.placeholder:not(.active)').on('click', function() {
				$(this).addClass('active');
				templateVMBox.find('#entity_name').focus();
			});

			templateVMBox.find('#cancel_entity').on('click', function(e) {
				e.stopPropagation();

				$(this).siblings('input').val('');

				templateVMBox.find('.entity-wrapper.placeholder')
						.removeClass('active');
			});

			templateVMBox.find('#add_entity').on('click', function(e) {
				addEntity(e);
			});

			templateVMBox.find('#entity_name').on('keypress', function(e) {
				var code = e.keyCode || e.which;

				if (code === 13) {
					addEntity(e);
				}
			});

			templateVMBox.find('.saved-entities').on('click', '.delete-entity', function() {
				$(this).parents('.entity-wrapper').remove();
			});
		},

		//vmboxesMergeData: function(originalData, template, greetingControl, temporaryGreetingControl) {
		dialplansMergeData: function(originalData, template, greetingControl, temporaryGreetingControl) {
			var self = this,
				formData = monster.ui.getFormData('form_vmbox'),
				mergedData = $.extend(true, {}, originalData, formData);

			// Rebuild list of recipients from UI
			/*
			mergedData.notify_email_addresses = [];
			template.find('.saved-entities .entity-wrapper').each(function() {
				mergedData.notify_email_addresses.push($(this).data('name'));
			});

			mergedData.not_configurable = !formData.extra.configurable;

			if (mergedData.pin === '') {
				delete mergedData.pin;
			}
			*/

			// Delete data that is obsolete (migrated to notify_email_addresses)
			/*
			if (mergedData.hasOwnProperty('notify_email_address')) {
				delete mergedData.notify_email_address;
			}

			if (mergedData.timezone && mergedData.timezone === 'inherit') {
				delete mergedData.timezone;
			}

			mergedData.media.unavailable = greetingControl.getValue();
			if (mergedData.media && mergedData.media.unavailable === 'none') {
				delete mergedData.media.unavailable;
			}

			mergedData.media.temporary_unavailable = temporaryGreetingControl.getValue();
			if (mergedData.media && mergedData.media.temporary_unavailable === 'none') {
				delete mergedData.media.temporary_unavailable;
			}

			if (mergedData.media_extension && mergedData.media_extension === 'default') {
				delete mergedData.media_extension;
			}
			*/

			delete mergedData.extra;

			return mergedData;
		},

		//vmboxesFormatData: function(data) {
		dialplansFormatData: function(data) {
			var self = this;

			console.log("dialplansFormatData || data sebelum diformat : ", data);

			return _.merge({
				require_pin: true,
				check_if_owner: true
			//}, data.vmbox, {
			}, data[0], {
				//extra: _.pick(data, [
				//	'mediaList'
				//])
			});
		},

		//vmboxesFormatListData: function(results) {
		dialplansFormatListData: function(results) {

			console.log("Plain data will proceed on dialplansFormatListData : ", results);
			
			//var mapUsers = _.keyBy(results.users, 'id');
			var mapAccounts = results.accounts.id;

			console.log("data on mapAccounts : ", mapAccounts);

			// Delete System Objects -- We not use it here!
			if (results.accounts.dial_plan !== undefined){
				delete results.accounts.dial_plan.system;
			}
			
			//var result = Object.keys(results.accounts.dial_plan).map((key) => [key, results.accounts.dial_plan[key]]);
			//console.table(result);

			return {
				//countVMBoxes: _.size(results.vmboxes),
				countDialplans: _.size(results.accounts.dial_plan),
				//vmboxes: _
				dialplans: _
					//.chain(results.vmboxes)
					.chain(results.accounts.dial_plan)
					//.chain(results)
					/*
					//.chain(Object.keys(results.accounts.dial_plan))
					//.map(function(vmbox) {
					.map(function(dialplan) {
						return _.merge({
							//friendlyOwnerName: _
							friendlyDescription: _
								//.chain(mapUsers)
								.chain(mapAccounts)
								//.get(_.get(vmbox, 'owner_id'), {
								.get(_.get(dialplan, Object.keys(dialplan)), {
									//first_name: '-',
									//last_name: '-'
									pattern : '-'
								})
								//.thru(monster.util.getUserFullName)
								.thru(dialplan)
								//.value()
						//}, vmbox);
						}, dialplan);
					})
					*/
					//.sortBy(_.flow([
						//_.partial(_.get, _, 'mailbox'),
					//	_.partial(_.get, _, 'description'),
					//	_.parseInt
					//]))
					.value()
			};
		},

		/* Utils */
		//vmboxesGetEditData: function(id, callback) {
		dialplansGetEditData: function(id, callback) {
			var self = this;

			monster.parallel({
				//vmbox: function(callback) {
				dialplan: function(callback) {
					if (id) {
						//self.vmboxesGetVmbox(id, function(dataVmbox) {
						/*
						self.dialplansGetPattern(id, function(dataPattern) {
							//callback(null, dataVmbox);
							callback(null, dataPattern);
						});
						*/
						
						//var LocalStorageData = JSON.parse(localStorage.getItem('FetchedAccountsDialplans'));
						var LocalStorageData = self.dial_plan;

						var dialplanId = [id];

						var filteredDialplan = Object.keys(LocalStorageData)
						.filter(key => dialplanId.includes(key))
						.reduce((obj, key) => {
							obj[key] = LocalStorageData[key];
							return obj;
						}, {});

						console.log("Selected dialplan to edit : ", filteredDialplan);

						callback(null, filteredDialplan);

					} else {
						callback(null, {});
					}
				}
				/*,
				mediaList: function(callback) {
					self.callApi({
						resource: 'media.list',
						data: {
							accountId: self.accountId
						},
						success: function(data) {
							callback(null, data.data);
						}
					});
				}
				*/
			}, function(error, results) {
				
				console.log("dialplansGetEditData || Data sebelum format dan callback : ", results.dialplan);
				
				//var formattedData = self.vmboxesFormatData(results);
				//var formattedData = self.dialplansFormatData(results.dialplan);

				//console.log("dialplansGetEditData || Data setelah format dan callback : ", formattedData);

				//callback && callback(formattedData);
				callback && callback(results.dialplan);
			});
		},

		/*
		//vmboxesGetVmbox: function(voicemailId, callbackSuccess, callbackError) {
		dialplansGetPattern: function(dialplanId, callbackSuccess, callbackError) {
			var self = this;

			
			self.callApi({
				resource: 'voicemail.get',
				data: {
					accountId: self.accountId,
					voicemailId: voicemailId
				},
				success: function(data) {
					callbackSuccess && callbackSuccess(data.data);
				},
				error: function(data) {
					callbackError && callbackError(data);
				}
			});
			
		
		},
		*/

		//vmboxesSaveVmbox: function(vmboxData, callback) {
		dialplansSavePattern: function(PatternData, callback) {
			var self = this;

			if (PatternData.id) {
				//self.vmboxesUpdateVmbox(vmboxData, callback);
				self.dialplansUpdatePattern(PatternData, callback);
			} else {
				//self.vmboxesCreateVmbox(vmboxData, callback);
				self.dialplansCreatePattern(PatternData, callback);
			}
		},

		//vmboxesCreateVmbox: function(vmboxData, callback) {
		dialplansCreatePattern: function(NewPatternData, callback) {
			var self = this;

			console.log("dialplansCreatePattern || Data Popupalted : ", NewPatternData);
			
			var pid = NewPatternData.pattern;
			var add_dial_plan = {};
			
			add_dial_plan[pid] = {
				prefix: NewPatternData.prefix,
				suffix: NewPatternData.suffix,
				description: NewPatternData.description
			}

			console.log("dialplansCreatePattern || Formatted data to push : ", add_dial_plan);
			console.log(self.dial_plan);

			
			self.callApi({
				resource: 'account.patch',
				data: {
					accountId: self.accountId,
					data: {
						dial_plan : add_dial_plan
					}
				},
				success: function(data) {
					callback(data.data);
				}
			});
			
		},

		//vmboxesUpdateVmbox: function(vmboxData, callbackSuccess, callbackError) {
		dialplansUpdatePattern: function(PatternData, callbackSuccess, callbackError) {
			var self = this;
			
			console.log("dialplansUpdatePattern || Populated input by form : ", PatternData);

			var data = PatternData;
			var pid = data.pattern;

			// Clean It
			delete self.dial_plan[pid];
			
			console.log("dialplansUpdatePattern || Our existing data, we remove the object : "+ pid + " from " + self.dial_plan);

			// Build it
			self.dial_plan[pid] = {
				prefix: data.prefix,
				suffix: data.suffix,
				description: data.description
			};
			
			//console.log("dialplansUpdatePattern || Data yang akan kita update : ", newPattern);
			console.log("dialplansUpdatePattern || Our formatted data, ready to send to API end : ", JSON.stringify(self.dial_plan));
			
			
			// Clean it first
			self.callApi({
				resource: 'account.patch',
				data: {
					accountId: self.accountId,
					data: {
						dial_plan : {}
					}
				},
				success: function(data) {
					//callbackSuccess && callbackSuccess(data.data);
					console.log(data.data);
				},
				error: function(data) {
					//callbackError && callbackError(data);
					console.log(data.data)
				}
			});
			
			// Add delay 3s to avoid conflicts
			setTimeout(function () {
				// Update
				self.callApi({
					resource: 'account.patch',
					data: {
						accountId: self.accountId,
						//data: vmboxData,
						data: {
							dial_plan : self.dial_plan
						}
						//voicemailId: vmboxData.id
					},
					success: function(data) {
						callbackSuccess && callbackSuccess(data.data);
					},
					error: function(data) {
						callbackError && callbackError(data);
					}
				});

			}, 500);
		},

		//vmboxesGetData: function(callback) {
		dialplansGetData: function(callback) {
			var self = this;

			monster.parallel({
				accounts: function(callback) {
					self.callApi({
						resource: 'account.get',
						data: {
							accountId: self.accountId,
							filters: {
								paginate: 'false'
							}
						},
						success: function(dataAccount) {
							callback && callback(null, dataAccount.data);
						}
					});
				}
				/*
				users: function(callback) {
					self.callApi({
						resource: 'user.list',
						data: {
							accountId: self.accountId,
							filters: {
								paginate: 'false'
							}
						},
						success: function(dataUsers) {
							callback && callback(null, dataUsers.data);
						}
					});
				},
				vmboxes: function(callback) {
					self.callApi({
						resource: 'voicemail.list',
						data: {
							accountId: self.accountId,
							filters: {
								paginate: 'false'
							}
						},
						success: function(datavmboxes) {
							callback(null, datavmboxes.data);
						}
					});
				}
				*/
			}, function(err, results) {

				//console.log(results);

				//self.vmboxesFormatListData(results);
				self.dialplansFormatListData(results);

				//console.log(results);

				callback && callback(results);
			});
		},

		/**
		 * Deletes a user voicemail box
		 * @param  {Object}   args
		 * @param  {Object}   args.voicemailId  ID of the voicemail box to delete
		 * @param  {Function} [args.success]    Success callback
		 * @param  {Function} [args.error]      Error callback
		 */
		//vmboxesDeleteVmbox: function(args) {
		dialplansDeletePattern: function(args) {
			var self = this,
				//voicemailId = args.voicemailId;
				dialplanId = args.dialplanId;

			// Delete the Object!
			delete self.dial_plan[dialplanId];

			// Clean it first
			self.callApi({
				resource: 'account.patch',
				data: {
					accountId: self.accountId,
					data: {
						dial_plan : {}
					}
				},
				success: function(data) {
					//callbackSuccess && callbackSuccess(data.data);
					//console.log(data.data);
				},
				error: function(data) {
					//callbackError && callbackError(data);
					console.log(data.data)
				}
			});
			
			// Add delay 3s to avoid conflicts
			setTimeout(function () {
				// Update
				self.callApi({
					resource: 'account.patch',
					data: {
						accountId: self.accountId,
						data: {
							dial_plan : self.dial_plan
						}
					},
					success: function(data) {
						//console.log(data.data)
					},
					error: function(data) {
						console.log(data.data)
					}
				});
				self.callApi({
					resource: 'account.get',
					data: {
						accountId: self.accountId,
						filters: {
							paginate: 'false'
						}
					},
					success: function(data) {
						//console.log(data.data)
					},
					error: function(data) {
						console.log(data.data)
					}
				});

			}, 500);

			/*
			monster.waterfall([
				function(callback) {
					self.vmboxesRequestDeleteVmbox({
						data: {
							voicemailId: voicemailId
						},
						success: function(deletedVmbox) {
							callback(null, deletedVmbox);
						},
						error: function() {
							callback(true);
						}
					});
				},
				function(vmbox, callback) {
					self.vmboxesGetUserMainCallflow({
						userId: vmbox.owner_id,
						success: function(userMainCallflow) {
							callback(null, vmbox, userMainCallflow);
						},
						error: function() {
							callback(true);
						}
					});
				},
				function(vmbox, userMainCallflow, callback) {
					if (_.isUndefined(userMainCallflow)) {
						callback(null);
						return;
					}
					self.vmboxesRemoveCallflowModule({
						callflow: userMainCallflow,
						module: 'voicemail',
						dataId: voicemailId,
						success: function() {
							callback(null, vmbox);
						},
						error: function() {
							callback(true);
						}
					});
				}
			], function(err, vmbox) {
				if (err) {
					_.has(args, 'error') && args.error(err);
				} else {
					_.has(args, 'success') && args.success(vmbox);
				}
			});
			*/
		},

		/**
		 * Deletes a user voicemail box
		 * @param  {Object}   args
		 * @param  {Object}   args.callflow   Callflow to modify
		 * @param  {String}   args.module     Module type to remove
		 * @param  {String}   args.dataId     ID of the data whose module should be removed
		 * @param  {Function} [args.success]  Success callback
		 * @param  {Function} [args.error]    Error callback
		 */
		vmboxesRemoveCallflowModule: function(args) {
			var self = this,
				callflow = args.callflow,
				parentFlow = callflow,
				flow = _.get(parentFlow, 'flow'),
				cfModule = args.module,
				dataId = args.dataId,
				callflowModified = false;

			monster.series([
				function(callback) {
					while (flow) {
						if (flow.module === cfModule && _.get(flow, 'data.id') === dataId) {
							var childFlow = _.get(flow, 'children._', {});
							if (_.has(parentFlow, 'flow')) {
								// The parent is the callflow itself
								parentFlow.flow = childFlow;
								flow = parentFlow.flow;
							} else if (_.isEmpty(childFlow)) {
								parentFlow.children = {};
								flow = null;
							} else {
								parentFlow.children._ = childFlow;
								flow = childFlow;
							}
							callflowModified = true;
						}

						parentFlow = flow;
						flow = _.get(flow, 'children._');
					}

					callback(null);
				},
				function(callback) {
					if (!callflowModified) {
						callback(null);
						return;
					}

					self.usersRequestUpdateCallflow({
						callflow: callflow,
						success: function() {
							callback(null);
						},
						error: function() {
							callback(true);
						}
					});
				}
			], function(err) {
				if (err) {
					_.has(args, 'error') && args.error();
				} else {
					_.has(args, 'success') && args.success();
				}
			});
		},

		/**
		 * Gets the main callflow for a user, by its user ID
		 * @param  {Object}   args
		 * @param  {String}   args.userId   User ID
		 * @param  {Function} args.success  Success callback
		 * @param  {Function} [args.error]  Error callback
		 */
		vmboxesGetUserMainCallflow: function(args) {
			var self = this,
				userId = args.userId;

			monster.waterfall([
				function(callback) {
					self.vmboxesRequestListCallflows({
						data: {
							filters: {
								filter_owner_id: userId,
								filter_type: 'mainUserCallflow',
								paginate: 'false'
							}
						},
						success: function(callflowsData) {
							callback(null, callflowsData);
						},
						error: function() {
							callback(true);
						}
					});
				},
				function(callflowsData, callback) {
					if (_.isEmpty(callflowsData)) {
						callback(null);
						return;
					}

					self.vmboxesRequestGetCallflow({
						data: {
							callflowId: _.head(callflowsData).id
						},
						success: function(data) {
							callback(null, data);
						},
						error: function() {
							callback(true);
						}
					});
				}
			], function(err, userMainCallflow) {
				if (err) {
					_.has(args, 'error') && args.error(err);
				} else {
					_.has(args, 'success') && args.success(userMainCallflow);
				}
			});
		},

		/**
		 * Request a list of callflows to te API
		 * @param  {Object}   args
		 * @param  {Object}   [args.data]
		 * @param  {Object}   [args.data.filters]  Querystring filters
		 * @param  {Function} [args.success]       Success callback
		 * @param  {Function} [args.error]         Error callback
		 */
		vmboxesRequestListCallflows: function(args) {
			var self = this;

			self.callApi({
				resource: 'callflow.list',
				data: _.merge({
					accountId: self.accountId
				}, args.data),
				success: function(data) {
					_.has(args, 'success') && args.success(data.data);
				},
				error: function(parsedError) {
					_.has(args, 'error') && args.error(parsedError);
				}
			});
		},

		/**
		 * Request a callflow to the API by ID
		 * @param  {Object}   args
		 * @param  {Object}   args.data
		 * @param  {String}   args.data.callflowId  Callflow ID
		 * @param  {Function} [args.success]        Success callback
		 * @param  {Function} [args.error]          Error callback
		 */
		vmboxesRequestGetCallflow: function(args) {
			var self = this;

			self.callApi({
				resource: 'callflow.get',
				data: _.merge({
					accountId: self.accountId
				}, args.data),
				success: function(data) {
					_.has(args, 'success') && args.success(data.data);
				},
				error: function(parsedError) {
					_.has(args, 'error') && args.error(parsedError);
				}
			});
		},

		/**
		 * Request a callflow to the API by ID
		 * @param  {Object}   args
		 * @param  {Object}   args.callflow   Callflow to update
		 * @param  {Function} [args.success]  Success callback
		 * @param  {Function} [args.error]    Error callback
		 */
		usersRequestUpdateCallflow: function(args) {
			var self = this,
				callflow = args.callflow;

			self.callApi({
				resource: 'callflow.update',
				data: {
					accountId: self.accountId,
					callflowId: callflow.id,
					data: callflow
				},
				success: function(data) {
					_.has(args, 'success') && args.success(data.data);
				},
				error: function(parsedError) {
					_.has(args, 'error') && args.error(parsedError);
				}
			});
		},

		/**
		 * Request the deletion of a voicemail box to the API, by its ID
		 * @param  {Object}   args
		 * @param  {Object}   args.data
		 * @param  {String}   args.data.voicemailId  Voicemail box ID
		 * @param  {Function} [args.success]         Success callback
		 * @param  {Function} [args.error]           Error callback
		 */
		vmboxesRequestDeleteVmbox: function(args) {
			var self = this;

			self.callApi({
				resource: 'voicemail.delete',
				data: _.merge({
					accountId: self.accountId,
					data: {}
				}, args.data),
				success: function(data) {
					_.has(args, 'success') && args.success(data.data);
				},
				error: function(parsedError) {
					_.has(args, 'error') && args.error(parsedError);
				}
			});
		}
	};

	return app;
});
